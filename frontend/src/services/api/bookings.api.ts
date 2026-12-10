import type { BookingItem } from '../../types/booking.types';
import { apiRequest } from './client';

export const bookingsApi = {
  bookTickets(params: {
    eventId: string;
    tickets: number;
    idempotencyKey: string;
  }): Promise<BookingItem> {
    return apiRequest<BookingItem>(`/events/${params.eventId}/book`, {
      method: 'POST',
      body: { tickets: params.tickets },
      headers: {
        'Idempotency-Key': params.idempotencyKey,
      },
      requiresAuth: true,
    });
  },

  getMyBookings(): Promise<BookingItem[]> {
    return apiRequest<BookingItem[]>('/bookings/me', {
      method: 'GET',
      requiresAuth: true,
    });
  },

  cancelBooking(bookingId: string): Promise<BookingItem> {
    return apiRequest<BookingItem>(`/bookings/${bookingId}/cancel`, {
      method: 'POST',
      requiresAuth: true,
    });
  },
};
