import type { PaginationMeta } from './api.types';

export type EventCategory = 'CONCERT' | 'CONFERENCE' | 'SPORTS' | 'THEATRE';

export interface EventItem {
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

export interface PaginatedEvents {
  data: EventItem[];
  meta: PaginationMeta;
}

export interface EventSearchParams {
  q?: string;
  name?: string;
  venue?: string;
  category?: EventCategory | '';
  dateFrom?: string;
  dateTo?: string;
  minPrice?: string;
  maxPrice?: string;
  page?: number;
  limit?: number;
  sortBy?: 'eventDate' | 'ticketPrice' | 'name' | 'createdAt';
  sortOrder?: 'asc' | 'desc';
}

export interface CreateEventPayload {
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  description: string;
  eventDate: string;
  ticketPrice: number;
  totalSeats: number;
  imageUrl: string;
}

export type UpdateEventPayload = Partial<CreateEventPayload>;
