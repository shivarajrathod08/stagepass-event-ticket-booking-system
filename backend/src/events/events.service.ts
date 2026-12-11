import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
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
    if (
      query.minPrice !== undefined &&
      query.maxPrice !== undefined &&
      query.minPrice > query.maxPrice
    ) {
      throw new BadRequestException(
        'Minimum price cannot exceed maximum price.',
      );
    }

    if (query.dateFrom && query.dateTo) {
      const fromDate =
        query.dateFrom.length === 10
          ? new Date(`${query.dateFrom}T00:00:00.000Z`)
          : new Date(query.dateFrom);
      const toDate =
        query.dateTo.length === 10
          ? new Date(`${query.dateTo}T23:59:59.999Z`)
          : new Date(query.dateTo);
      if (fromDate > toDate) {
        throw new BadRequestException('Start date cannot be after end date.');
      }
    }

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
    const updated = await this.eventsRepository.updateTransactional(id, dto);
    return mapEventToResponse(updated);
  }

  async delete(id: string): Promise<{ deleted: boolean; id: string }> {
    await this.eventsRepository.deleteTransactional(id);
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
