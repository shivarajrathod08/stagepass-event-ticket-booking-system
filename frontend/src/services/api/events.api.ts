import type {
  CreateEventPayload,
  EventItem,
  EventSearchParams,
  PaginatedEvents,
  UpdateEventPayload,
} from '../../types/event.types';
import { apiRequest } from './client';

function buildQueryString(params: EventSearchParams): string {
  const search = new URLSearchParams();

  if (params.q?.trim()) {
    search.set('q', params.q.trim());
  }
  if (params.name?.trim()) {
    search.set('name', params.name.trim());
  }
  if (params.venue?.trim()) {
    search.set('venue', params.venue.trim());
  }
  if (params.category) {
    search.set('category', params.category);
  }
  if (params.dateFrom) {
    search.set('dateFrom', params.dateFrom);
  }
  if (params.dateTo) {
    search.set('dateTo', params.dateTo);
  }
  if (params.minPrice !== undefined && params.minPrice !== '') {
    search.set('minPrice', params.minPrice);
  }
  if (params.maxPrice !== undefined && params.maxPrice !== '') {
    search.set('maxPrice', params.maxPrice);
  }
  if (params.page) {
    search.set('page', String(params.page));
  }
  if (params.limit) {
    search.set('limit', String(params.limit));
  }
  if (params.sortBy) {
    search.set('sortBy', params.sortBy);
  }
  if (params.sortOrder) {
    search.set('sortOrder', params.sortOrder);
  }

  const encoded = search.toString();
  return encoded ? `?${encoded}` : '';
}

function hasSearchCriteria(params: EventSearchParams): boolean {
  return Boolean(
    params.q?.trim() ||
      params.name?.trim() ||
      params.venue?.trim() ||
      params.category ||
      params.dateFrom ||
      params.dateTo ||
      (params.minPrice !== undefined && params.minPrice !== '') ||
      (params.maxPrice !== undefined && params.maxPrice !== ''),
  );
}

export const eventsApi = {
  listEvents(params: EventSearchParams = {}): Promise<PaginatedEvents> {
    const query = buildQueryString(params);
    const path = hasSearchCriteria(params)
      ? `/events/search${query}`
      : `/events${query}`;
    return apiRequest<PaginatedEvents>(path, { method: 'GET' });
  },

  listAdminEvents(params: EventSearchParams = {}): Promise<PaginatedEvents> {
    const query = buildQueryString(params);
    return apiRequest<PaginatedEvents>(`/events/admin/all${query}`, {
      method: 'GET',
      requiresAuth: true,
    });
  },

  getEventById(id: string): Promise<EventItem> {
    return apiRequest<EventItem>(`/events/${id}`, { method: 'GET' });
  },

  createEvent(payload: CreateEventPayload): Promise<EventItem> {
    return apiRequest<EventItem>('/events', {
      method: 'POST',
      body: payload,
      requiresAuth: true,
    });
  },

  updateEvent(id: string, payload: UpdateEventPayload): Promise<EventItem> {
    return apiRequest<EventItem>(`/events/${id}`, {
      method: 'PUT',
      body: payload,
      requiresAuth: true,
    });
  },

  deleteEvent(id: string): Promise<{ deleted: boolean; id: string }> {
    return apiRequest<{ deleted: boolean; id: string }>(`/events/${id}`, {
      method: 'DELETE',
      requiresAuth: true,
    });
  },

  addSeats(id: string, seats: number): Promise<EventItem> {
    return apiRequest<EventItem>(`/events/${id}/add-seats`, {
      method: 'POST',
      body: { seats },
      requiresAuth: true,
    });
  },
};
