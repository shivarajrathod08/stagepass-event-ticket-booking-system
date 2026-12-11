import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { bookingsApi } from '../services/api/bookings.api';
import { ApiClientError } from '../types/api.types';
import type { BookingItem } from '../types/booking.types';
import { eventQueryKeys } from './useEvents';

export const bookingQueryKeys = {
  mine: ['bookings', 'me'] as const,
};

export function useMyBookings(enabled = true) {
  return useQuery({
    queryKey: bookingQueryKeys.mine,
    queryFn: () => bookingsApi.getMyBookings(),
    enabled,
  });
}

export function useBookTicketsMutation(eventId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    retry: false,
    mutationFn: async (params: {
      tickets: number;
      idempotencyKey: string;
    }): Promise<BookingItem> => {
      try {
        return await bookingsApi.bookTickets({
          eventId,
          tickets: params.tickets,
          idempotencyKey: params.idempotencyKey,
        });
      } catch (error: unknown) {
        if (error instanceof ApiClientError && error.isTimeout) {
          await queryClient.invalidateQueries({
            queryKey: bookingQueryKeys.mine,
          });
          await queryClient.invalidateQueries({
            queryKey: eventQueryKeys.detail(eventId),
          });
          await queryClient.invalidateQueries({
            queryKey: eventQueryKeys.all,
          });
        }
        throw error;
      }
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: eventQueryKeys.detail(eventId),
      });
      void queryClient.invalidateQueries({ queryKey: eventQueryKeys.all });
      void queryClient.invalidateQueries({ queryKey: bookingQueryKeys.mine });
    },
  });
}

export function useCancelBookingMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    retry: false,
    mutationFn: async (bookingId: string): Promise<BookingItem> => {
      try {
        return await bookingsApi.cancelBooking(bookingId);
      } catch (error: unknown) {
        if (error instanceof ApiClientError && error.isTimeout) {
          await queryClient.invalidateQueries({
            queryKey: bookingQueryKeys.mine,
          });
          await queryClient.invalidateQueries({
            queryKey: eventQueryKeys.all,
          });
        }
        throw error;
      }
    },
    onSuccess: (updated) => {
      void queryClient.invalidateQueries({ queryKey: bookingQueryKeys.mine });
      void queryClient.invalidateQueries({
        queryKey: eventQueryKeys.detail(updated.eventId),
      });
      void queryClient.invalidateQueries({ queryKey: eventQueryKeys.all });
    },
  });
}
