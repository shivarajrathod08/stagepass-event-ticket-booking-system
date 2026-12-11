import { EventCategory } from '@prisma/client';
import request from 'supertest';
import {
  createAdminUser,
  createTestApp,
  httpServer,
  resetDatabase,
  TestContext,
} from './helpers/test-app.helper';

interface AuthPayload {
  accessToken: string;
}

interface EventPayload {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  description: string;
  eventDate: string;
  ticketPrice: number;
  totalSeats: number;
  availableSeats: number;
  imageUrl: string;
}

interface EventListPayload {
  data: EventPayload[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

function daysFromNowIso(days: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  d.setUTCHours(19, 0, 0, 0);
  return d.toISOString();
}

describe('Event Management & Search (e2e)', () => {
  let ctx: TestContext;
  let adminToken: string;
  let userToken: string;

  beforeAll(async () => {
    ctx = await createTestApp();
  });

  beforeEach(async () => {
    await resetDatabase(ctx.prisma);

    await createAdminUser(
      ctx.prisma,
      'admin@stagepass.test',
      'AdminPassword123!',
    );

    const adminLogin = await request(httpServer(ctx))
      .post('/api/auth/login')
      .send({
        email: 'admin@stagepass.test',
        password: 'AdminPassword123!',
      })
      .expect(200);
    adminToken = (adminLogin.body as AuthPayload).accessToken;

    const userRegister = await request(httpServer(ctx))
      .post('/api/auth/register')
      .send({
        name: 'Standard User',
        email: 'user@stagepass.test',
        password: 'UserPassword123!',
      })
      .expect(201);
    userToken = (userRegister.body as AuthPayload).accessToken;
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  it('POST /api/events creates an event for ADMIN and rejects non-admin with 403', async () => {
    const payload = {
      eventCode: 'EVT-1001',
      name: 'Midnight Echoes World Tour',
      venue: 'Madison Square Garden, New York',
      category: EventCategory.CONCERT,
      description: 'Arena concert with spatial audio.',
      eventDate: daysFromNowIso(20),
      ticketPrice: 89.5,
      totalSeats: 300,
      imageUrl: '/images/events/concert-midnight-echoes.jpg',
    };

    await request(httpServer(ctx))
      .post('/api/events')
      .set('Authorization', `Bearer ${userToken}`)
      .send(payload)
      .expect(403);

    const response = await request(httpServer(ctx))
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(payload)
      .expect(201);

    const created = response.body as EventPayload;
    expect(created.eventCode).toBe('EVT-1001');
    expect(created.availableSeats).toBe(300);
    expect(created.ticketPrice).toBe(89.5);
  });

  it('POST /api/events rejects duplicate eventCode with 409 Conflict', async () => {
    const payload = {
      eventCode: 'EVT-DUP1',
      name: 'CloudScale Summit',
      venue: 'Moscone Center, SF',
      category: EventCategory.CONFERENCE,
      description: 'Systems architecture conference.',
      eventDate: daysFromNowIso(30),
      ticketPrice: 249,
      totalSeats: 200,
      imageUrl: '/images/events/conference-cloudscale.jpg',
    };

    await request(httpServer(ctx))
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(payload)
      .expect(201);

    await request(httpServer(ctx))
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ...payload, eventCode: 'evt-dup1', name: 'Duplicate Code' })
      .expect(409);
  });

  it('PUT /api/events/:id updates an event and rejects duplicate code or unknown ID', async () => {
    const first = await request(httpServer(ctx))
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'EVT-A1',
        name: 'Event Alpha',
        venue: 'Venue A',
        category: EventCategory.SPORTS,
        description: 'Championship game.',
        eventDate: daysFromNowIso(15),
        ticketPrice: 120,
        totalSeats: 100,
        imageUrl: '/images/events/sports-premier-finals.jpg',
      })
      .expect(201);

    const second = await request(httpServer(ctx))
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'EVT-B2',
        name: 'Event Beta',
        venue: 'Venue B',
        category: EventCategory.THEATRE,
        description: 'Classic stage play.',
        eventDate: daysFromNowIso(25),
        ticketPrice: 80,
        totalSeats: 150,
        imageUrl: '/images/events/theatre-glass-menagerie.jpg',
      })
      .expect(201);

    const firstId = (first.body as EventPayload).id;
    const secondId = (second.body as EventPayload).id;

    const updated = await request(httpServer(ctx))
      .put(`/api/events/${firstId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Event Alpha Updated',
        ticketPrice: 135,
      })
      .expect(200);

    expect((updated.body as EventPayload).name).toBe('Event Alpha Updated');
    expect((updated.body as EventPayload).ticketPrice).toBe(135);

    await request(httpServer(ctx))
      .put(`/api/events/${secondId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ eventCode: 'EVT-A1' })
      .expect(409);

    await request(httpServer(ctx))
      .put('/api/events/00000000-0000-0000-0000-000000000000')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Missing' })
      .expect(404);
  });

  it('DELETE /api/events/:id deletes unbooked event and returns 404 for unknown ID', async () => {
    const created = await request(httpServer(ctx))
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'EVT-DEL1',
        name: 'Deletable Concert',
        venue: 'Civic Hall',
        category: EventCategory.CONCERT,
        description: 'Test deletion.',
        eventDate: daysFromNowIso(10),
        ticketPrice: 60,
        totalSeats: 80,
        imageUrl: '/images/events/concert-symphony-stars.jpg',
      })
      .expect(201);

    const eventId = (created.body as EventPayload).id;

    await request(httpServer(ctx))
      .delete(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    await request(httpServer(ctx))
      .get(`/api/events/${eventId}`)
      .expect(404);

    await request(httpServer(ctx))
      .delete('/api/events/00000000-0000-0000-0000-000000000000')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(404);
  });

  it('GET /api/events lists upcoming events sorted and paginated while excluding past events', async () => {
    await ctx.prisma.event.create({
      data: {
        eventCode: 'EVT-PAST',
        name: 'Past Architecture Forum',
        venue: 'Javits Center',
        category: EventCategory.CONFERENCE,
        description: 'Already finished.',
        eventDate: new Date(Date.now() - 86400000 * 5),
        ticketPrice: '150.00',
        totalSeats: 100,
        availableSeats: 20,
        imageUrl: '/images/events/conference-cloudscale.jpg',
      },
    });

    await request(httpServer(ctx))
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'EVT-UP1',
        name: 'Upcoming Event One',
        venue: 'Hall One',
        category: EventCategory.CONCERT,
        description: 'Upcoming show.',
        eventDate: daysFromNowIso(5),
        ticketPrice: 50,
        totalSeats: 100,
        imageUrl: '/images/events/concert-midnight-echoes.jpg',
      })
      .expect(201);

    await request(httpServer(ctx))
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'EVT-UP2',
        name: 'Upcoming Event Two',
        venue: 'Hall Two',
        category: EventCategory.THEATRE,
        description: 'Upcoming play.',
        eventDate: daysFromNowIso(10),
        ticketPrice: 90,
        totalSeats: 100,
        imageUrl: '/images/events/theatre-glass-menagerie.jpg',
      })
      .expect(201);

    const response = await request(httpServer(ctx))
      .get('/api/events?page=1&limit=10')
      .expect(200);

    const list = response.body as EventListPayload;
    expect(list.meta.total).toBe(2);
    expect(list.data.map((e) => e.eventCode)).toEqual(['EVT-UP1', 'EVT-UP2']);
  });

  it('GET /api/events/search supports name, venue, category, date, price, and combined filters', async () => {
    const date10 = daysFromNowIso(10);
    const date25 = daysFromNowIso(25);
    const date40 = daysFromNowIso(40);

    await ctx.prisma.event.createMany({
      data: [
        {
          eventCode: 'EVT-S1',
          name: 'Midnight Echoes World Tour',
          venue: 'Madison Square Garden, New York',
          category: EventCategory.CONCERT,
          description: 'Rock concert.',
          eventDate: new Date(date10),
          ticketPrice: '89.00',
          totalSeats: 300,
          availableSeats: 50,
          imageUrl: '/images/events/concert-midnight-echoes.jpg',
        },
        {
          eventCode: 'EVT-S2',
          name: 'CloudScale Summit 2027',
          venue: 'Moscone Center West, San Francisco',
          category: EventCategory.CONFERENCE,
          description: 'Cloud conference.',
          eventDate: new Date(date25),
          ticketPrice: '249.00',
          totalSeats: 300,
          availableSeats: 100,
          imageUrl: '/images/events/conference-cloudscale.jpg',
        },
        {
          eventCode: 'EVT-S3',
          name: 'Symphony Under the Stars',
          venue: 'Hollywood Bowl, Los Angeles',
          category: EventCategory.CONCERT,
          description: 'Classical concert.',
          eventDate: new Date(date40),
          ticketPrice: '65.00',
          totalSeats: 400,
          availableSeats: 200,
          imageUrl: '/images/events/concert-symphony-stars.jpg',
        },
      ],
    });

    const byName = await request(httpServer(ctx))
      .get('/api/events/search?name=midnight')
      .expect(200);
    expect((byName.body as EventListPayload).data).toHaveLength(1);
    expect((byName.body as EventListPayload).data[0].eventCode).toBe('EVT-S1');

    const byVenue = await request(httpServer(ctx))
      .get('/api/events/search?venue=moscone')
      .expect(200);
    expect((byVenue.body as EventListPayload).data).toHaveLength(1);
    expect((byVenue.body as EventListPayload).data[0].eventCode).toBe('EVT-S2');

    const byCategory = await request(httpServer(ctx))
      .get('/api/events/search?category=CONCERT')
      .expect(200);
    expect((byCategory.body as EventListPayload).data).toHaveLength(2);

    const byDate = await request(httpServer(ctx))
      .get(
        `/api/events/search?dateFrom=${encodeURIComponent(daysFromNowIso(20))}&dateTo=${encodeURIComponent(daysFromNowIso(30))}`,
      )
      .expect(200);
    expect((byDate.body as EventListPayload).data).toHaveLength(1);
    expect((byDate.body as EventListPayload).data[0].eventCode).toBe('EVT-S2');

    const byPrice = await request(httpServer(ctx))
      .get('/api/events/search?minPrice=70&maxPrice=100')
      .expect(200);
    expect((byPrice.body as EventListPayload).data).toHaveLength(1);
    expect((byPrice.body as EventListPayload).data[0].eventCode).toBe('EVT-S1');

    const combined = await request(httpServer(ctx))
      .get('/api/events/search?category=CONCERT&venue=hollywood&maxPrice=75')
      .expect(200);
    expect((combined.body as EventListPayload).data).toHaveLength(1);
    expect((combined.body as EventListPayload).data[0].eventCode).toBe('EVT-S3');

    await request(httpServer(ctx))
      .get('/api/events/search?minPrice=200&maxPrice=50')
      .expect(400);

    await request(httpServer(ctx))
      .get('/api/events/search?dateFrom=2027-06-10&dateTo=2027-06-01')
      .expect(400);

    await request(httpServer(ctx))
      .get('/api/events/not-a-valid-uuid')
      .expect(400);
  });

  it('POST /api/events/:id/add-seats increases total and available seats for ADMIN only', async () => {
    const created = await request(httpServer(ctx))
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'EVT-SEAT',
        name: 'Capacity Test Event',
        venue: 'Arena One',
        category: EventCategory.SPORTS,
        description: 'Testing seat addition.',
        eventDate: daysFromNowIso(18),
        ticketPrice: 100,
        totalSeats: 100,
        imageUrl: '/images/events/sports-premier-finals.jpg',
      })
      .expect(201);

    const eventId = (created.body as EventPayload).id;

    await request(httpServer(ctx))
      .post(`/api/events/${eventId}/add-seats`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ seats: 25 })
      .expect(403);

    await request(httpServer(ctx))
      .post(`/api/events/${eventId}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: -5 })
      .expect(400);

    await request(httpServer(ctx))
      .post(`/api/events/${eventId}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 1.5 })
      .expect(400);

    const updated = await request(httpServer(ctx))
      .post(`/api/events/${eventId}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 50 })
      .expect(200);

    const body = updated.body as EventPayload;
    expect(body.totalSeats).toBe(150);
    expect(body.availableSeats).toBe(150);
  });
});
