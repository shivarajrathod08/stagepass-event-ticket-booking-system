import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { CreateEventDto } from './dto/create-event.dto';
import {
  EventResponse,
  mapEventToResponse,
  PaginatedEventsResponse,
} from './dto/event-response.dto';
import { ListEventsQueryDto, SearchEventsQueryDto } from './dto/search-events.dto';
import { UpdateEventDto } from './dto/update-event.dto';
import { EventsRepository } from './events.repository';

@Injectable()
export class EventsService {
  constructor(private readonly eventsRepository: EventsRepository) {}

  async listUpcoming(
    query: ListEventsQueryDto,
  ): Promise<PaginatedEventsResponse> {
    const result = await this.eventsRepository.listUpcoming(query);
    return {
      data: result.items.map(mapEventToResponse),
      meta: {
        total: result.total,
        page: query.page,
        limit: query.limit,
        totalPages: Math.max(1, Math.ceil(result.total / query.limit)),
      },
    };
  }

  async listAllForAdmin(
    query: ListEventsQueryDto,
  ): Promise<PaginatedEventsResponse> {
    const result = await this.eventsRepository.listAllForAdmin(query);
    return {
      data: result.items.map(mapEventToResponse),
      meta: {
        total: result.total,
        page: query.page,
        limit: query.limit,
        totalPages: Math.max(1, Math.ceil(result.total / query.limit)),
      },
    };
  }

  async searchUpcoming(
    query: SearchEventsQueryDto,
  ): Promise<PaginatedEventsResponse> {
    const result = await this.eventsRepository.searchUpcoming(query);
    return {
      data: result.items.map(mapEventToResponse),
      meta: {
        total: result.total,
        page: query.page,
        limit: query.limit,
        totalPages: Math.max(1, Math.ceil(result.total / query.limit)),
      },
    };
  }

  async getById(id: string): Promise<EventResponse> {
    const event = await this.eventsRepository.findById(id);
    if (!event) {
      throw new NotFoundException('Event not found.');
    }
    return mapEventToResponse(event);
  }

  async create(dto: CreateEventDto): Promise<EventResponse> {
    const existing = await this.eventsRepository.findByEventCode(dto.eventCode);
    if (existing) {
      throw new ConflictException(
        `An event with code ${dto.eventCode} already exists.`,
      );
    }

    const created = await this.eventsRepository.create(dto);
    return mapEventToResponse(created);
  }

  async update(id: string, dto: UpdateEventDto): Promise<EventResponse> {
    const existing = await this.eventsRepository.findById(id);
    if (!existing) {
      throw new NotFoundException('Event not found.');
    }

    if (dto.eventCode && dto.eventCode !== existing.eventCode) {
      const duplicate = await this.eventsRepository.findByEventCode(
        dto.eventCode,
      );
      if (duplicate && duplicate.id !== id) {
        throw new ConflictException(
          `An event with code ${dto.eventCode} already exists.`,
        );
      }
    }

    let nextTotalSeats = existing.totalSeats;
    let nextAvailableSeats = existing.availableSeats;

    if (dto.totalSeats !== undefined) {
      const bookedSeats = existing.totalSeats - existing.availableSeats;
      if (dto.totalSeats < bookedSeats) {
        throw new BadRequestException(
          `Total seats cannot be reduced below ${bookedSeats} already booked seats.`,
        );
      }
      nextTotalSeats = dto.totalSeats;
      nextAvailableSeats = dto.totalSeats - bookedSeats;
    }

    const updated = await this.eventsRepository.update(id, {
      eventCode: dto.eventCode,
      name: dto.name,
      venue: dto.venue,
      category: dto.category,
      description: dto.description,
      eventDate: dto.eventDate ? new Date(dto.eventDate) : undefined,
      ticketPrice:
        dto.ticketPrice !== undefined
          ? new Prisma.Decimal(dto.ticketPrice.toFixed(2))
          : undefined,
      totalSeats: nextTotalSeats,
      availableSeats: nextAvailableSeats,
      imageUrl: dto.imageUrl,
    });

    return mapEventToResponse(updated);
  }

  async delete(id: string): Promise<{ deleted: boolean; id: string }> {
    const existing = await this.eventsRepository.findById(id);
    if (!existing) {
      throw new NotFoundException('Event not found.');
    }

    const bookingCount = await this.eventsRepository.countBookingsForEvent(id);
    if (bookingCount > 0) {
      throw new ConflictException(
        'Cannot delete an event with existing booking history.',
      );
    }

    await this.eventsRepository.delete(id);
    return { deleted: true, id };
  }

  async addSeats(id: string, seats: number): Promise<EventResponse> {
    const existing = await this.eventsRepository.findById(id);
    if (!existing) {
      throw new NotFoundException('Event not found.');
    }

    const updated = await this.eventsRepository.addSeats(id, seats);
    return mapEventToResponse(updated);
  }
}
