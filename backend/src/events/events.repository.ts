import { Injectable } from '@nestjs/common';
import { Event, EventCategory, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateEventDto } from './dto/create-event.dto';
import { ListEventsQueryDto, SearchEventsQueryDto } from './dto/search-events.dto';

export interface EventSearchResult {
  items: Event[];
  total: number;
}

@Injectable()
export class EventsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string): Promise<Event | null> {
    return this.prisma.event.findUnique({ where: { id } });
  }

  async findByEventCode(eventCode: string): Promise<Event | null> {
    return this.prisma.event.findUnique({
      where: { eventCode: eventCode.trim().toUpperCase() },
    });
  }

  async countBookingsForEvent(eventId: string): Promise<number> {
    return this.prisma.booking.count({ where: { eventId } });
  }

  async create(dto: CreateEventDto): Promise<Event> {
    return this.prisma.event.create({
      data: {
        eventCode: dto.eventCode,
        name: dto.name,
        venue: dto.venue,
        category: dto.category,
        description: dto.description,
        eventDate: new Date(dto.eventDate),
        ticketPrice: new Prisma.Decimal(dto.ticketPrice.toFixed(2)),
        totalSeats: dto.totalSeats,
        availableSeats: dto.totalSeats,
        imageUrl: dto.imageUrl,
      },
    });
  }

  async update(
    id: string,
    data: {
      eventCode?: string;
      name?: string;
      venue?: string;
      category?: EventCategory;
      description?: string;
      eventDate?: Date;
      ticketPrice?: Prisma.Decimal;
      totalSeats?: number;
      availableSeats?: number;
      imageUrl?: string;
    },
  ): Promise<Event> {
    return this.prisma.event.update({
      where: { id },
      data,
    });
  }

  async delete(id: string): Promise<void> {
    await this.prisma.event.delete({ where: { id } });
  }

  async addSeats(id: string, seats: number): Promise<Event> {
    return this.prisma.event.update({
      where: { id },
      data: {
        totalSeats: { increment: seats },
        availableSeats: { increment: seats },
      },
    });
  }

  async listUpcoming(query: ListEventsQueryDto): Promise<EventSearchResult> {
    const now = new Date();
    const where: Prisma.EventWhereInput = {
      eventDate: { gt: now },
    };

    const [items, total] = await Promise.all([
      this.prisma.event.findMany({
        where,
        orderBy: { [query.sortBy]: query.sortOrder },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.event.count({ where }),
    ]);

    return { items, total };
  }

  async listAllForAdmin(query: ListEventsQueryDto): Promise<EventSearchResult> {
    const [items, total] = await Promise.all([
      this.prisma.event.findMany({
        orderBy: { [query.sortBy]: query.sortOrder },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.event.count(),
    ]);

    return { items, total };
  }

  async searchUpcoming(query: SearchEventsQueryDto): Promise<EventSearchResult> {
    const now = new Date();
    const andFilters: Prisma.EventWhereInput[] = [
      { eventDate: { gt: now } },
    ];

    if (query.q) {
      andFilters.push({
        OR: [
          { name: { contains: query.q, mode: 'insensitive' } },
          { venue: { contains: query.q, mode: 'insensitive' } },
          { eventCode: { contains: query.q, mode: 'insensitive' } },
        ],
      });
    }

    if (query.name) {
      andFilters.push({
        name: { contains: query.name, mode: 'insensitive' },
      });
    }

    if (query.venue) {
      andFilters.push({
        venue: { contains: query.venue, mode: 'insensitive' },
      });
    }

    if (query.category) {
      andFilters.push({ category: query.category });
    }

    if (query.dateFrom) {
      const fromDate =
        query.dateFrom.length === 10
          ? new Date(`${query.dateFrom}T00:00:00.000Z`)
          : new Date(query.dateFrom);
      andFilters.push({ eventDate: { gte: fromDate } });
    }

    if (query.dateTo) {
      const toDate =
        query.dateTo.length === 10
          ? new Date(`${query.dateTo}T23:59:59.999Z`)
          : new Date(query.dateTo);
      andFilters.push({ eventDate: { lte: toDate } });
    }

    if (query.minPrice !== undefined) {
      andFilters.push({
        ticketPrice: { gte: new Prisma.Decimal(query.minPrice.toFixed(2)) },
      });
    }

    if (query.maxPrice !== undefined) {
      andFilters.push({
        ticketPrice: { lte: new Prisma.Decimal(query.maxPrice.toFixed(2)) },
      });
    }

    const where: Prisma.EventWhereInput = { AND: andFilters };

    const [items, total] = await Promise.all([
      this.prisma.event.findMany({
        where,
        orderBy: { [query.sortBy]: query.sortOrder },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.event.count({ where }),
    ]);

    return { items, total };
  }
}
