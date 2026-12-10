import type { EventCategory } from './event.types';

export type BookingStatus = 'CONFIRMED' | 'CANCELLED';

export interface BookingEventSummary {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  eventDate: string;
  imageUrl: string;
  availableSeats: number;
  totalSeats: number;
}

export interface BookingItem {
  id: string;
  bookingReference: string;
  userId: string;
  eventId: string;
  tickets: number;
  ticketPriceAtBooking: number;
  totalPrice: number;
  status: BookingStatus;
  bookedAt: string;
  updatedAt: string;
  event: BookingEventSummary;
}
