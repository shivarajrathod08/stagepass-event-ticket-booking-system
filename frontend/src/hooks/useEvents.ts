import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { eventsApi } from '../services/api/events.api';
import type { EventSearchParams } from '../types/event.types';

export const eventQueryKeys = {
  all: ['events'] as const,
  list: (params: EventSearchParams) => ['events', 'list', params] as const,
  adminList: (params: EventSearchParams) =>
    ['events', 'admin-list', params] as const,
  detail: (id: string) => ['events', 'detail', id] as const,
};

export function useEventsList(params: EventSearchParams, enabled = true) {
  return useQuery({
    queryKey: eventQueryKeys.list(params),
    queryFn: () => eventsApi.listEvents(params),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useAdminEventsList(params: EventSearchParams) {
  return useQuery({
    queryKey: eventQueryKeys.adminList(params),
    queryFn: () => eventsApi.listAdminEvents(params),
    placeholderData: keepPreviousData,
  });
}

export function useEventDetails(id: string) {
  return useQuery({
    queryKey: eventQueryKeys.detail(id),
    queryFn: () => eventsApi.getEventById(id),
    enabled: Boolean(id),
  });
}
