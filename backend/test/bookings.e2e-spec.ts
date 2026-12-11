import { BookingStatus, EventCategory } from '@prisma/client';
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
  user: {
    id: string;
    email: string;
  };
}

interface BookingPayload {
  id: string;
  bookingReference: string;
  userId: string;
  eventId: string;
  tickets: number;
  ticketPriceAtBooking: number;
  totalPrice: number;
  status: BookingStatus;
  bookedAt: string;
  event: {
    id: string;
    eventCode: string;
    name: string;
    venue: string;
    category: EventCategory;
    eventDate: string;
    imageUrl: string;
  };
}

function futureDate(days: number): Date {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  date.setUTCHours(19, 30, 0, 0);
  return date;
}

describe('Ticket Booking, Concurrency & Cancellation (e2e)', () => {
  let ctx: TestContext;
  let adminToken: string;
  let userOneToken: string;
  let userTwoToken: string;
  let userOneId: string;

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

    const u1 = await request(httpServer(ctx))
      .post('/api/auth/register')
      .send({
        name: 'User One',
        email: 'user1@stagepass.test',
        password: 'UserPassword123!',
      })
      .expect(201);
    userOneToken = (u1.body as AuthPayload).accessToken;
    userOneId = (u1.body as AuthPayload).user.id;

    const u2 = await request(httpServer(ctx))
      .post('/api/auth/register')
      .send({
        name: 'User Two',
        email: 'user2@stagepass.test',
        password: 'UserPassword123!',
      })
      .expect(201);
    userTwoToken = (u2.body as AuthPayload).accessToken;
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  it('books single and multiple tickets accurately with decimal precision and deducts seats', async () => {
    const event = await ctx.prisma.event.create({
      data: {
        eventCode: 'EVT-BK1',
        name: 'Precision Acoustic Live',
        venue: 'Symphony Center',
        category: EventCategory.CONCERT,
        description: 'Live acoustic showcase.',
        eventDate: futureDate(20),
        ticketPrice: '49.99',
        totalSeats: 20,
        availableSeats: 20,
        imageUrl: '/images/events/concert-symphony-stars.jpg',
      },
    });

    const single = await request(httpServer(ctx))
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .send({ tickets: 1 })
      .expect(201);

    const singleBody = single.body as BookingPayload;
    expect(singleBody.tickets).toBe(1);
    expect(singleBody.ticketPriceAtBooking).toBe(49.99);
    expect(singleBody.totalPrice).toBe(49.99);
    expect(singleBody.status).toBe(BookingStatus.CONFIRMED);
    expect(singleBody.bookingReference).toMatch(/^SP-/);

    const multi = await request(httpServer(ctx))
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .send({ tickets: 3 })
      .expect(201);

    const multiBody = multi.body as BookingPayload;
    expect(multiBody.tickets).toBe(3);
    expect(multiBody.totalPrice).toBe(149.97);

    const refreshed = await ctx.prisma.event.findUniqueOrThrow({
      where: { id: event.id },
    });
    expect(refreshed.availableSeats).toBe(16);
  });

  it('validates invalid ticket quantities, sold-out events, past events, and leaves seats unchanged', async () => {
    const upcoming = await ctx.prisma.event.create({
      data: {
        eventCode: 'EVT-VAL1',
        name: 'Validation Concert',
        venue: 'Arena',
        category: EventCategory.CONCERT,
        description: 'Testing rules.',
        eventDate: futureDate(15),
        ticketPrice: '75.00',
        totalSeats: 5,
        availableSeats: 2,
        imageUrl: '/images/events/concert-midnight-echoes.jpg',
      },
    });

    const soldOut = await ctx.prisma.event.create({
      data: {
        eventCode: 'EVT-ZERO',
        name: 'Sold Out Show',
        venue: 'Club',
        category: EventCategory.THEATRE,
        description: 'Sold out.',
        eventDate: futureDate(15),
        ticketPrice: '60.00',
        totalSeats: 10,
        availableSeats: 0,
        imageUrl: '/images/events/theatre-glass-menagerie.jpg',
      },
    });

    const past = await ctx.prisma.event.create({
      data: {
        eventCode: 'EVT-OLD',
        name: 'Past Conference',
        venue: 'Hall',
        category: EventCategory.CONFERENCE,
        description: 'Already ended.',
        eventDate: new Date(Date.now() - 86400000),
        ticketPrice: '120.00',
        totalSeats: 50,
        availableSeats: 30,
        imageUrl: '/images/events/conference-cloudscale.jpg',
      },
    });

    await request(httpServer(ctx))
      .post(`/api/events/${upcoming.id}/book`)
      .send({ tickets: 1 })
      .expect(401);

    await request(httpServer(ctx))
      .post(`/api/events/${upcoming.id}/book`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .send({ tickets: 0 })
      .expect(400);

    await request(httpServer(ctx))
      .post(`/api/events/${upcoming.id}/book`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .send({ tickets: -2 })
      .expect(400);

    await request(httpServer(ctx))
      .post(`/api/events/${upcoming.id}/book`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .send({ tickets: 1.5 })
      .expect(400);

    await request(httpServer(ctx))
      .post(`/api/events/${upcoming.id}/book`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .send({})
      .expect(400);

    await request(httpServer(ctx))
      .post(`/api/events/${upcoming.id}/book`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .send({ tickets: 3 })
      .expect(409);

    await request(httpServer(ctx))
      .post(`/api/events/${soldOut.id}/book`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .send({ tickets: 1 })
      .expect(409);

    await request(httpServer(ctx))
      .post(`/api/events/${past.id}/book`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .send({ tickets: 1 })
      .expect(400);

    await request(httpServer(ctx))
      .post(`/api/events/${upcoming.id}/book`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .send({ tickets: 3000000000 })
      .expect(400);

    await request(httpServer(ctx))
      .post('/api/events/00000000-0000-0000-0000-000000000000/book')
      .set('Authorization', `Bearer ${userOneToken}`)
      .send({ tickets: 1 })
      .expect(404);

    const refreshedUpcoming = await ctx.prisma.event.findUniqueOrThrow({
      where: { id: upcoming.id },
    });
    expect(refreshedUpcoming.availableSeats).toBe(2);
  });

  it('preserves historical booking prices after admin updates event ticket price and blocks deleting booked events', async () => {
    const event = await ctx.prisma.event.create({
      data: {
        eventCode: 'EVT-HIST',
        name: 'Dynamic Price Gala',
        venue: 'Opera House',
        category: EventCategory.THEATRE,
        description: 'Historical pricing verification.',
        eventDate: futureDate(30),
        ticketPrice: '89.00',
        totalSeats: 100,
        availableSeats: 100,
        imageUrl: '/images/events/theatre-glass-menagerie.jpg',
      },
    });

    const booked = await request(httpServer(ctx))
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .send({ tickets: 2 })
      .expect(201);

    const bookingId = (booked.body as BookingPayload).id;

    await request(httpServer(ctx))
      .put(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ticketPrice: 145 })
      .expect(200);

    await request(httpServer(ctx))
      .delete(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(409);

    const myBookings = await request(httpServer(ctx))
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${userOneToken}`)
      .expect(200);

    const list = myBookings.body as BookingPayload[];
    expect(list).toHaveLength(1);
    expect(list[0].id).toBe(bookingId);
    expect(list[0].ticketPriceAtBooking).toBe(89);
    expect(list[0].totalPrice).toBe(178);
  });

  it('isolates GET /api/bookings/me per authenticated user and supports idempotency keys', async () => {
    const event = await ctx.prisma.event.create({
      data: {
        eventCode: 'EVT-IDEMP',
        name: 'CloudScale Summit',
        venue: 'Moscone Center',
        category: EventCategory.CONFERENCE,
        description: 'Idempotency test.',
        eventDate: futureDate(22),
        ticketPrice: '200.00',
        totalSeats: 50,
        availableSeats: 50,
        imageUrl: '/images/events/conference-cloudscale.jpg',
      },
    });

    const first = await request(httpServer(ctx))
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .set('Idempotency-Key', 'idem-req-123')
      .send({ tickets: 2 })
      .expect(201);

    const duplicate = await request(httpServer(ctx))
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .set('Idempotency-Key', 'idem-req-123')
      .send({ tickets: 2 })
      .expect(201);

    expect((duplicate.body as BookingPayload).id).toBe(
      (first.body as BookingPayload).id,
    );

    await request(httpServer(ctx))
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .set('Idempotency-Key', 'idem-req-123')
      .send({ tickets: 4 })
      .expect(409);

    const refreshed = await ctx.prisma.event.findUniqueOrThrow({
      where: { id: event.id },
    });
    expect(refreshed.availableSeats).toBe(48);

    const userTwoBookings = await request(httpServer(ctx))
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${userTwoToken}`)
      .expect(200);
    expect(userTwoBookings.body).toEqual([]);
  });

  it('prevents overselling under concurrent booking attempts for the last remaining seats', async () => {
    const event = await ctx.prisma.event.create({
      data: {
        eventCode: 'EVT-RACE',
        name: 'High Demand Finals',
        venue: 'MetLife Arena',
        category: EventCategory.SPORTS,
        description: 'Concurrency race test.',
        eventDate: futureDate(25),
        ticketPrice: '150.00',
        totalSeats: 100,
        availableSeats: 3,
        imageUrl: '/images/events/sports-premier-finals.jpg',
      },
    });

    const tokens = [userOneToken, userTwoToken];
    const concurrentRequests = Array.from({ length: 10 }, (_, idx) =>
      request(httpServer(ctx))
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${tokens[idx % 2]}`)
        .send({ tickets: 1 }),
    );

    const results = await Promise.all(concurrentRequests);
    const successes = results.filter((res) => res.status === 201);
    const conflicts = results.filter((res) => res.status === 409);

    expect(successes).toHaveLength(3);
    expect(conflicts).toHaveLength(7);

    const updatedEvent = await ctx.prisma.event.findUniqueOrThrow({
      where: { id: event.id },
    });
    expect(updatedEvent.availableSeats).toBe(0);
    expect(updatedEvent.availableSeats).toBeGreaterThanOrEqual(0);

    const confirmedCount = await ctx.prisma.booking.count({
      where: { eventId: event.id, status: BookingStatus.CONFIRMED },
    });
    expect(confirmedCount).toBe(3);

    const partialEvent = await ctx.prisma.event.create({
      data: {
        eventCode: 'EVT-RACE2',
        name: 'Two-Ticket Contention Match',
        venue: 'City Arena',
        category: EventCategory.SPORTS,
        description: 'Partial seat contention test.',
        eventDate: futureDate(28),
        ticketPrice: '120.00',
        totalSeats: 10,
        availableSeats: 3,
        imageUrl: '/images/events/sports-premier-finals.jpg',
      },
    });

    const twoTicketContention = await Promise.all([
      request(httpServer(ctx))
        .post(`/api/events/${partialEvent.id}/book`)
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ tickets: 2 }),
      request(httpServer(ctx))
        .post(`/api/events/${partialEvent.id}/book`)
        .set('Authorization', `Bearer ${userTwoToken}`)
        .send({ tickets: 2 }),
    ]);

    expect(twoTicketContention.filter((r) => r.status === 201)).toHaveLength(1);
    expect(twoTicketContention.filter((r) => r.status === 409)).toHaveLength(1);

    const partialAfter = await ctx.prisma.event.findUniqueOrThrow({
      where: { id: partialEvent.id },
    });
    expect(partialAfter.availableSeats).toBe(1);

    const exactLastTwoEvent = await ctx.prisma.event.create({
      data: {
        eventCode: 'EVT-RACE3',
        name: 'Exact Two-Seat Contention',
        venue: 'Grand Arena',
        category: EventCategory.CONCERT,
        description: 'Exact 2 remaining seats race.',
        eventDate: futureDate(30),
        ticketPrice: '90.00',
        totalSeats: 10,
        availableSeats: 2,
        imageUrl: '/images/events/concert-midnight-echoes.jpg',
      },
    });

    const exactRace = await Promise.all([
      request(httpServer(ctx))
        .post(`/api/events/${exactLastTwoEvent.id}/book`)
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ tickets: 2 }),
      request(httpServer(ctx))
        .post(`/api/events/${exactLastTwoEvent.id}/book`)
        .set('Authorization', `Bearer ${userTwoToken}`)
        .send({ tickets: 2 }),
    ]);

    expect(exactRace.filter((r) => r.status === 201)).toHaveLength(1);
    expect(exactRace.filter((r) => r.status === 409)).toHaveLength(1);

    const exactAfter = await ctx.prisma.event.findUniqueOrThrow({
      where: { id: exactLastTwoEvent.id },
    });
    expect(exactAfter.availableSeats).toBe(0);

    const adminUpdateRaceEvent = await ctx.prisma.event.create({
      data: {
        eventCode: 'EVT-UPD-RACE',
        name: 'Concurrent Edit & Book Event',
        venue: 'Civic Hall',
        category: EventCategory.CONFERENCE,
        description: 'Verifies admin update does not clobber seat deduction.',
        eventDate: futureDate(35),
        ticketPrice: '100.00',
        totalSeats: 10,
        availableSeats: 10,
        imageUrl: '/images/events/conference-cloudscale.jpg',
      },
    });

    const [editRes, bookRes] = await Promise.all([
      request(httpServer(ctx))
        .put(`/api/events/${adminUpdateRaceEvent.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Concurrent Edit & Book Event Updated' }),
      request(httpServer(ctx))
        .post(`/api/events/${adminUpdateRaceEvent.id}/book`)
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ tickets: 3 }),
    ]);

    expect(editRes.status).toBe(200);
    expect(bookRes.status).toBe(201);

    const afterConcurrentEdit = await ctx.prisma.event.findUniqueOrThrow({
      where: { id: adminUpdateRaceEvent.id },
    });
    expect(afterConcurrentEdit.name).toBe(
      'Concurrent Edit & Book Event Updated',
    );
    expect(afterConcurrentEdit.availableSeats).toBe(7);
  });

  it('enforces cancellation ownership, event start time, double-cancel prevention, and concurrent cancellation safety', async () => {
    const upcomingEvent = await ctx.prisma.event.create({
      data: {
        eventCode: 'EVT-CANC',
        name: 'Cancellable Concert',
        venue: 'Hollywood Bowl',
        category: EventCategory.CONCERT,
        description: 'Cancellation flow test.',
        eventDate: futureDate(18),
        ticketPrice: '95.00',
        totalSeats: 50,
        availableSeats: 50,
        imageUrl: '/images/events/concert-symphony-stars.jpg',
      },
    });

    const bookedRes = await request(httpServer(ctx))
      .post(`/api/events/${upcomingEvent.id}/book`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .send({ tickets: 4 })
      .expect(201);
    const bookingId = (bookedRes.body as BookingPayload).id;

    await request(httpServer(ctx))
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${userTwoToken}`)
      .expect(403);

    await request(httpServer(ctx))
      .post('/api/bookings/00000000-0000-0000-0000-000000000000/cancel')
      .set('Authorization', `Bearer ${userOneToken}`)
      .expect(404);

    const concurrentCancels = await Promise.all(
      Array.from({ length: 5 }, () =>
        request(httpServer(ctx))
          .post(`/api/bookings/${bookingId}/cancel`)
          .set('Authorization', `Bearer ${userOneToken}`),
      ),
    );

    const cancelSuccesses = concurrentCancels.filter((r) => r.status === 200);
    const cancelConflicts = concurrentCancels.filter((r) => r.status === 409);

    expect(cancelSuccesses).toHaveLength(1);
    expect(cancelConflicts).toHaveLength(4);
    expect((cancelSuccesses[0].body as BookingPayload).status).toBe(
      BookingStatus.CANCELLED,
    );

    const restoredEvent = await ctx.prisma.event.findUniqueOrThrow({
      where: { id: upcomingEvent.id },
    });
    expect(restoredEvent.availableSeats).toBe(50);

    await request(httpServer(ctx))
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .expect(409);

    const history = await request(httpServer(ctx))
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${userOneToken}`)
      .expect(200);
    expect((history.body as BookingPayload[])[0].status).toBe(
      BookingStatus.CANCELLED,
    );

    const startedEvent = await ctx.prisma.event.create({
      data: {
        eventCode: 'EVT-STARTED',
        name: 'Already Started Event',
        venue: 'Hall',
        category: EventCategory.CONFERENCE,
        description: 'Started.',
        eventDate: new Date(Date.now() - 3600000),
        ticketPrice: '100.00',
        totalSeats: 50,
        availableSeats: 48,
        imageUrl: '/images/events/conference-ai-systems.jpg',
      },
    });

    const pastBooking = await ctx.prisma.booking.create({
      data: {
        bookingReference: 'SP-PAST01',
        userId: userOneId,
        eventId: startedEvent.id,
        tickets: 2,
        ticketPriceAtBooking: '100.00',
        totalPrice: '200.00',
        status: BookingStatus.CONFIRMED,
      },
    });

    await request(httpServer(ctx))
      .post(`/api/bookings/${pastBooking.id}/cancel`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .expect(400);
  });
});
