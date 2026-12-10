import { Booking, BookingStatus, Event, EventCategory } from '@prisma/client';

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

export interface BookingResponse {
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

export type BookingWithEvent = Booking & { event: Event };

export function mapBookingToResponse(
  booking: BookingWithEvent,
): BookingResponse {
  return {
    id: booking.id,
    bookingReference: booking.bookingReference,
    userId: booking.userId,
    eventId: booking.eventId,
    tickets: booking.tickets,
    ticketPriceAtBooking: Number(booking.ticketPriceAtBooking.toFixed(2)),
    totalPrice: Number(booking.totalPrice.toFixed(2)),
    status: booking.status,
    bookedAt: booking.bookedAt.toISOString(),
    updatedAt: booking.updatedAt.toISOString(),
    event: {
      id: booking.event.id,
      eventCode: booking.event.eventCode,
      name: booking.event.name,
      venue: booking.event.venue,
      category: booking.event.category,
      eventDate: booking.event.eventDate.toISOString(),
      imageUrl: booking.event.imageUrl,
      availableSeats: booking.event.availableSeats,
      totalSeats: booking.event.totalSeats,
    },
  };
}
