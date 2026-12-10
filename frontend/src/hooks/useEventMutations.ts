import { useMutation, useQueryClient } from '@tanstack/react-query';
import { eventsApi } from '../services/api/events.api';
import type {
  CreateEventPayload,
  UpdateEventPayload,
} from '../types/event.types';
import { eventQueryKeys } from './useEvents';

export function useCreateEventMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    retry: false,
    mutationFn: (payload: CreateEventPayload) => eventsApi.createEvent(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: eventQueryKeys.all });
    },
  });
}

export function useUpdateEventMutation(eventId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    retry: false,
    mutationFn: (payload: UpdateEventPayload) =>
      eventsApi.updateEvent(eventId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: eventQueryKeys.all });
      void queryClient.invalidateQueries({
        queryKey: eventQueryKeys.detail(eventId),
      });
    },
  });
}

export function useDeleteEventMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    retry: false,
    mutationFn: (eventId: string) => eventsApi.deleteEvent(eventId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: eventQueryKeys.all });
    },
  });
}

export function useAddSeatsMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    retry: false,
    mutationFn: ({ eventId, seats }: { eventId: string; seats: number }) =>
      eventsApi.addSeats(eventId, seats),
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({ queryKey: eventQueryKeys.all });
      void queryClient.invalidateQueries({
        queryKey: eventQueryKeys.detail(variables.eventId),
      });
    },
  });
}
