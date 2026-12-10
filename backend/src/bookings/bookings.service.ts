import { Injectable } from '@nestjs/common';
import { BookingsRepository } from './bookings.repository';
import {
  BookingResponse,
  mapBookingToResponse,
} from './dto/booking-response.dto';

@Injectable()
export class BookingsService {
  constructor(private readonly bookingsRepository: BookingsRepository) {}

  async bookTickets(params: {
    userId: string;
    eventId: string;
    tickets: number;
    idempotencyKey?: string;
  }): Promise<BookingResponse> {
    const booking =
      await this.bookingsRepository.createTransactionalBooking(params);
    return mapBookingToResponse(booking);
  }

  async getMyBookings(userId: string): Promise<BookingResponse[]> {
    const bookings = await this.bookingsRepository.findByUserId(userId);
    return bookings.map(mapBookingToResponse);
  }

  async cancelBooking(params: {
    bookingId: string;
    userId: string;
  }): Promise<BookingResponse> {
    const cancelled =
      await this.bookingsRepository.cancelTransactionalBooking(params);
    return mapBookingToResponse(cancelled);
  }
}
