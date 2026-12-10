import { Event, EventCategory } from '@prisma/client';

export interface EventResponse {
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
  createdAt: string;
  updatedAt: string;
}

export interface PaginatedEventsResponse {
  data: EventResponse[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export function mapEventToResponse(event: Event): EventResponse {
  return {
    id: event.id,
    eventCode: event.eventCode,
    name: event.name,
    venue: event.venue,
    category: event.category,
    description: event.description,
    eventDate: event.eventDate.toISOString(),
    ticketPrice: Number(event.ticketPrice.toFixed(2)),
    totalSeats: event.totalSeats,
    availableSeats: event.availableSeats,
    imageUrl: event.imageUrl,
    createdAt: event.createdAt.toISOString(),
    updatedAt: event.updatedAt.toISOString(),
  };
}
