import { Controller, Get, UseGuards } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import request from 'supertest';
import { App } from 'supertest/types';
import { configureApp } from './app.setup';

@Controller('proxy-test')
@UseGuards(ThrottlerGuard)
class ProxyTestController {
  @Get()
  getOk(): { ok: boolean } {
    return { ok: true };
  }
}

describe('configureApp proxy, throttling, and CORS normalization', () => {
  let app: NestExpressApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [
        ThrottlerModule.forRoot([
          {
            ttl: 60000,
            limit: 2,
          },
        ]),
      ],
      controllers: [ProxyTestController],
      providers: [
        {
          provide: ConfigService,
          useValue: {
            getOrThrow: (key: string) => {
              if (key === 'FRONTEND_URL') {
                return ' https://stagepass.vercel.app/ , , https://preview.stagepass.vercel.app/ ';
              }
              throw new Error(`Missing key: ${key}`);
            },
          },
        },
      ],
    }).compile();

    app = moduleRef.createNestApplication<NestExpressApplication>();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('tracks ThrottlerGuard rate limits per X-Forwarded-For client IP behind trust proxy', async () => {
    const server = app.getHttpServer() as App;

    await request(server)
      .get('/api/proxy-test')
      .set('X-Forwarded-For', '198.51.100.10')
      .expect(200);

    await request(server)
      .get('/api/proxy-test')
      .set('X-Forwarded-For', '198.51.100.10')
      .expect(200);

    await request(server)
      .get('/api/proxy-test')
      .set('X-Forwarded-For', '198.51.100.10')
      .expect(429);

    await request(server)
      .get('/api/proxy-test')
      .set('X-Forwarded-For', '198.51.100.20')
      .expect(200);
  });

  it('normalizes trailing slashes and ignores empty entries in FRONTEND_URL CORS origins', async () => {
    const server = app.getHttpServer() as App;

    const allowed = await request(server)
      .get('/api/proxy-test')
      .set('X-Forwarded-For', '198.51.100.30')
      .set('Origin', 'https://stagepass.vercel.app')
      .expect(200);

    expect(allowed.headers['access-control-allow-origin']).toBe(
      'https://stagepass.vercel.app',
    );

    const blocked = await request(server)
      .get('/api/proxy-test')
      .set('X-Forwarded-For', '198.51.100.31')
      .set('Origin', 'https://untrusted.example.com')
      .expect(200);

    expect(blocked.headers['access-control-allow-origin']).toBeUndefined();
  });
});
