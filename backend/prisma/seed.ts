import 'dotenv/config';
import { EventCategory, PrismaClient, Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

function futureDate(daysFromNow: number, hour: number, minute: number): Date {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + daysFromNow);
  date.setUTCHours(hour, minute, 0, 0);
  return date;
}

function pastDate(daysAgo: number, hour: number, minute: number): Date {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() - daysAgo);
  date.setUTCHours(hour, minute, 0, 0);
  return date;
}

async function seed(): Promise<void> {
  const isProduction = process.env.NODE_ENV === 'production';

  if (!isProduction) {
    const adminEmail = process.env.DEV_ADMIN_EMAIL;
    const adminPassword = process.env.DEV_ADMIN_PASSWORD;
    const adminName = process.env.DEV_ADMIN_NAME ?? 'StagePass Admin';

    if (adminEmail && adminPassword) {
      const adminPasswordHash = await bcrypt.hash(adminPassword, 10);
      await prisma.user.upsert({
        where: { email: adminEmail.toLowerCase() },
        update: {
          name: adminName,
          passwordHash: adminPasswordHash,
          role: Role.ADMIN,
        },
        create: {
          name: adminName,
          email: adminEmail.toLowerCase(),
          passwordHash: adminPasswordHash,
          role: Role.ADMIN,
        },
      });
    }

    const demoUserPasswordHash = await bcrypt.hash('StagePassUser!2026', 10);
    await prisma.user.upsert({
      where: { email: 'aarav.mehta@stagepass.local' },
      update: {},
      create: {
        name: 'Aarav Mehta',
        email: 'aarav.mehta@stagepass.local',
        passwordHash: demoUserPasswordHash,
        role: Role.USER,
      },
    });
  }

  const events = [
    {
      eventCode: 'EVT-1042',
      name: 'Midnight Echoes World Tour',
      venue: 'Madison Square Garden, New York',
      category: EventCategory.CONCERT,
      description:
        'An unforgettable arena performance featuring full-spectrum stage production, spatial audio engineering, and special guest appearances across a 24-song setlist.',
      eventDate: futureDate(45, 20, 0),
      ticketPrice: '89.00',
      totalSeats: 300,
      availableSeats: 42,
      imageUrl: '/images/events/concert-midnight-echoes.jpg',
    },
    {
      eventCode: 'EVT-2089',
      name: 'CloudScale Summit 2027',
      venue: 'Moscone Center West, San Francisco',
      category: EventCategory.CONFERENCE,
      description:
        'CloudScale Summit brings together principal engineers, distributed systems architects, and infrastructure leaders for keynotes, eBPF observability labs, and multi-region resilience workshops.',
      eventDate: futureDate(62, 9, 0),
      ticketPrice: '249.00',
      totalSeats: 300,
      availableSeats: 118,
      imageUrl: '/images/events/conference-cloudscale.jpg',
    },
    {
      eventCode: 'EVT-3114',
      name: 'National Premier Finals',
      venue: 'MetLife Arena, East Rutherford',
      category: EventCategory.SPORTS,
      description:
        'Championship showdown under the floodlights with full pre-match fan zone access, lower-bowl sightlines, and live statistical stadium telemetry.',
      eventDate: futureDate(75, 18, 30),
      ticketPrice: '145.00',
      totalSeats: 500,
      availableSeats: 8,
      imageUrl: '/images/events/sports-premier-finals.jpg',
    },
    {
      eventCode: 'EVT-4027',
      name: 'The Glass Menagerie Revival',
      venue: 'Royal National Theatre, London',
      category: EventCategory.THEATRE,
      description:
        'A critically acclaimed evening revival featuring intimate stage lighting, live chamber accompaniment, and post-performance director talkback.',
      eventDate: futureDate(90, 19, 30),
      ticketPrice: '75.00',
      totalSeats: 250,
      availableSeats: 0,
      imageUrl: '/images/events/theatre-glass-menagerie.jpg',
    },
    {
      eventCode: 'EVT-5190',
      name: 'Symphony Under the Stars',
      venue: 'Hollywood Bowl, Los Angeles',
      category: EventCategory.CONCERT,
      description:
        'An open-air twilight classical performance by an 85-piece orchestra performing contemporary film scores and late-romantic symphonic works.',
      eventDate: futureDate(104, 20, 0),
      ticketPrice: '65.00',
      totalSeats: 400,
      availableSeats: 64,
      imageUrl: '/images/events/concert-symphony-stars.jpg',
    },
    {
      eventCode: 'EVT-6205',
      name: 'AI Systems Engineering Conf',
      venue: 'Austin Convention Center, Austin',
      category: EventCategory.CONFERENCE,
      description:
        'Deep technical sessions covering inference optimization, evaluation harnesses, distributed training clusters, and production agent reliability.',
      eventDate: futureDate(120, 9, 30),
      ticketPrice: '349.00',
      totalSeats: 350,
      availableSeats: 19,
      imageUrl: '/images/events/conference-ai-systems.jpg',
    },
    {
      eventCode: 'EVT-7011',
      name: 'Nordic Chamber Jazz Night',
      venue: 'Barbican Hall, London',
      category: EventCategory.CONCERT,
      description:
        'An acoustic showcase of contemporary Scandinavian jazz quartets with custom spatial sound design.',
      eventDate: futureDate(135, 20, 0),
      ticketPrice: '58.00',
      totalSeats: 180,
      availableSeats: 95,
      imageUrl: '/images/events/concert-midnight-echoes.jpg',
    },
    {
      eventCode: 'EVT-0901',
      name: 'Spring Architecture Forum',
      venue: 'Javits Center, New York',
      category: EventCategory.CONFERENCE,
      description:
        'Annual systems architecture retrospective featuring keynote panels and interactive design reviews.',
      eventDate: pastDate(14, 10, 0),
      ticketPrice: '199.00',
      totalSeats: 200,
      availableSeats: 24,
      imageUrl: '/images/events/conference-cloudscale.jpg',
    },
  ];

  for (const event of events) {
    await prisma.event.upsert({
      where: { eventCode: event.eventCode },
      update: {},
      create: event,
    });
  }
}

seed()
  .catch((error: unknown) => {
    process.stderr.write(
      `Seed failed: ${error instanceof Error ? error.message : 'Unknown error'}\n`,
    );
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
