import { JwtService } from '@nestjs/jwt';
import { Role } from '@prisma/client';
import request from 'supertest';
import {
  createAdminUser,
  createTestApp,
  resetDatabase,
  TestContext,
} from './helpers/test-app.helper';

interface AuthPayload {
  accessToken: string;
  user: {
    id: string;
    name: string;
    email: string;
    role: Role;
    passwordHash?: string;
  };
}

interface ErrorPayload {
  success: boolean;
  statusCode: number;
  message: string;
  error: string;
  timestamp: string;
  path: string;
}

describe('Authentication & Authorization (e2e)', () => {
  let ctx: TestContext;

  beforeAll(async () => {
    ctx = await createTestApp();
  });

  beforeEach(async () => {
    await resetDatabase(ctx.prisma);
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  it('GET /api/health returns service and database status', async () => {
    const response = await request(ctx.app.getHttpServer())
      .get('/api/health')
      .expect(200);

    expect(response.body).toEqual({
      status: 'ok',
      database: 'connected',
    });
  });

  it('POST /api/auth/register creates a USER account and ignores client-supplied role', async () => {
    const response = await request(ctx.app.getHttpServer())
      .post('/api/auth/register')
      .send({
        name: 'Aarav Mehta',
        email: 'aarav@example.com',
        password: 'StrongPassword1!',
        role: 'ADMIN',
      })
      .expect(201);

    const body = response.body as AuthPayload;
    expect(body.accessToken).toEqual(expect.any(String));
    expect(body.user.email).toBe('aarav@example.com');
    expect(body.user.name).toBe('Aarav Mehta');
    expect(body.user.role).toBe(Role.USER);
    expect(body.user.passwordHash).toBeUndefined();
  });

  it('POST /api/auth/register rejects duplicate email with 409 Conflict', async () => {
    await request(ctx.app.getHttpServer())
      .post('/api/auth/register')
      .send({
        name: 'Aarav Mehta',
        email: 'aarav@example.com',
        password: 'StrongPassword1!',
      })
      .expect(201);

    const response = await request(ctx.app.getHttpServer())
      .post('/api/auth/register')
      .send({
        name: 'Aarav Clone',
        email: 'AARAV@example.com',
        password: 'StrongPassword1!',
      })
      .expect(409);

    const body = response.body as ErrorPayload;
    expect(body.success).toBe(false);
    expect(body.statusCode).toBe(409);
  });

  it('POST /api/auth/register rejects invalid email with 400 Bad Request', async () => {
    const response = await request(ctx.app.getHttpServer())
      .post('/api/auth/register')
      .send({
        name: 'Aarav Mehta',
        email: 'not-an-email',
        password: 'StrongPassword1!',
      })
      .expect(400);

    const body = response.body as ErrorPayload;
    expect(body.success).toBe(false);
    expect(body.statusCode).toBe(400);
  });

  it('POST /api/auth/register rejects weak password with 400 Bad Request', async () => {
    const response = await request(ctx.app.getHttpServer())
      .post('/api/auth/register')
      .send({
        name: 'Aarav Mehta',
        email: 'aarav@example.com',
        password: 'weak',
      })
      .expect(400);

    const body = response.body as ErrorPayload;
    expect(body.success).toBe(false);
    expect(body.statusCode).toBe(400);
  });

  it('POST /api/auth/login authenticates valid credentials and returns JWT', async () => {
    await request(ctx.app.getHttpServer())
      .post('/api/auth/register')
      .send({
        name: 'Aarav Mehta',
        email: 'aarav@example.com',
        password: 'StrongPassword1!',
      })
      .expect(201);

    const response = await request(ctx.app.getHttpServer())
      .post('/api/auth/login')
      .send({
        email: 'aarav@example.com',
        password: 'StrongPassword1!',
      })
      .expect(200);

    const body = response.body as AuthPayload;
    expect(body.accessToken).toEqual(expect.any(String));
    expect(body.user.email).toBe('aarav@example.com');
    expect(body.user.passwordHash).toBeUndefined();
  });

  it('POST /api/auth/login rejects invalid credentials with 401 Unauthorized', async () => {
    await request(ctx.app.getHttpServer())
      .post('/api/auth/register')
      .send({
        name: 'Aarav Mehta',
        email: 'aarav@example.com',
        password: 'StrongPassword1!',
      })
      .expect(201);

    const response = await request(ctx.app.getHttpServer())
      .post('/api/auth/login')
      .send({
        email: 'aarav@example.com',
        password: 'WrongPassword1!',
      })
      .expect(401);

    const body = response.body as ErrorPayload;
    expect(body.success).toBe(false);
    expect(body.statusCode).toBe(401);
  });

  it('GET /api/auth/me rejects missing, invalid, and expired tokens with 401', async () => {
    await request(ctx.app.getHttpServer()).get('/api/auth/me').expect(401);

    await request(ctx.app.getHttpServer())
      .get('/api/auth/me')
      .set('Authorization', 'Bearer malformed.token.value')
      .expect(401);

    const jwtService = ctx.app.get(JwtService);
    const expiredToken = await jwtService.signAsync(
      { sub: 'fake-user', email: 'fake@example.com', role: Role.USER },
      { expiresIn: '-10s' },
    );

    await request(ctx.app.getHttpServer())
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${expiredToken}`)
      .expect(401);
  });

  it('blocks non-admin user from admin endpoints with 403 Forbidden', async () => {
    const registerResponse = await request(ctx.app.getHttpServer())
      .post('/api/auth/register')
      .send({
        name: 'Regular User',
        email: 'user@example.com',
        password: 'StrongPassword1!',
      })
      .expect(201);

    const token = (registerResponse.body as AuthPayload).accessToken;

    await request(ctx.app.getHttpServer())
      .post('/api/events')
      .set('Authorization', `Bearer ${token}`)
      .send({
        eventCode: 'EVT-9999',
        name: 'Unauthorized Event',
        venue: 'Test Venue',
        category: 'CONCERT',
        description: 'Should fail authorization',
        eventDate: new Date(Date.now() + 86400000).toISOString(),
        ticketPrice: 50,
        totalSeats: 100,
        imageUrl: '/images/events/concert-midnight-echoes.jpg',
      })
      .expect(403);
  });

  it('allows admin user to access authenticated profile with ADMIN role', async () => {
    await createAdminUser(ctx.prisma, 'admin@stagepass.test', 'AdminPassword123!');

    const loginResponse = await request(ctx.app.getHttpServer())
      .post('/api/auth/login')
      .send({
        email: 'admin@stagepass.test',
        password: 'AdminPassword123!',
      })
      .expect(200);

    const token = (loginResponse.body as AuthPayload).accessToken;

    const meResponse = await request(ctx.app.getHttpServer())
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(meResponse.body).toMatchObject({
      email: 'admin@stagepass.test',
      role: Role.ADMIN,
    });
  });
});
