import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BookingStatus, Prisma } from '@prisma/client';
import { randomBytes } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { BookingWithEvent } from './dto/booking-response.dto';

interface LockedEventRow {
  id: string;
  event_date: Date;
  ticket_price: Prisma.Decimal;
  available_seats: number;
}

interface LockedBookingRow {
  id: string;
  user_id: string;
  event_id: string;
  tickets: number;
  status: BookingStatus;
}

@Injectable()
export class BookingsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findByUserId(userId: string): Promise<BookingWithEvent[]> {
    return this.prisma.booking.findMany({
      where: { userId },
      include: { event: true },
      orderBy: { bookedAt: 'desc' },
    });
  }

  async createTransactionalBooking(params: {
    userId: string;
    eventId: string;
    tickets: number;
    idempotencyKey?: string;
  }): Promise<BookingWithEvent> {
    const { userId, eventId, tickets, idempotencyKey } = params;

    if (idempotencyKey && idempotencyKey.length > 128) {
      throw new BadRequestException(
        'Idempotency-Key must not exceed 128 characters.',
      );
    }

    return this.prisma.$transaction(async (tx) => {
      const lockedEvents = await tx.$queryRaw<LockedEventRow[]>`
        SELECT id, event_date, ticket_price, available_seats
        FROM events
        WHERE id = ${eventId}
        FOR UPDATE
      `;

      if (lockedEvents.length === 0) {
        throw new NotFoundException('Event not found.');
      }

      if (idempotencyKey) {
        const existing = await tx.booking.findUnique({
          where: {
            userId_idempotencyKey: {
              userId,
              idempotencyKey,
            },
          },
          include: { event: true },
        });

        if (existing) {
          if (existing.eventId !== eventId) {
            throw new ConflictException(
              'Idempotency key has already been used for another event.',
            );
          }
          if (existing.tickets !== tickets) {
            throw new ConflictException(
              'Idempotency key has already been used with a different ticket quantity.',
            );
          }
          return existing;
        }
      }

      const eventRow = lockedEvents[0];
      if (eventRow.event_date <= new Date()) {
        throw new BadRequestException(
          'Cannot book tickets for an event that has already started or passed.',
        );
      }

      if (eventRow.available_seats < tickets) {
        throw new ConflictException(
          eventRow.available_seats === 0
            ? 'This event is sold out.'
            : `Only ${eventRow.available_seats} seat(s) remaining for this event.`,
        );
      }

      const decremented = await tx.event.updateMany({
        where: {
          id: eventId,
          availableSeats: { gte: tickets },
        },
        data: {
          availableSeats: { decrement: tickets },
        },
      });

      if (decremented.count !== 1) {
        throw new ConflictException('Insufficient seats available.');
      }

      const priceAtBooking = new Prisma.Decimal(eventRow.ticket_price);
      const totalPrice = priceAtBooking.mul(tickets);
      const bookingReference = `SP-${randomBytes(4).toString('hex').toUpperCase()}`;

      return tx.booking.create({
        data: {
          bookingReference,
          userId,
          eventId,
          tickets,
          ticketPriceAtBooking: priceAtBooking,
          totalPrice,
          status: BookingStatus.CONFIRMED,
          idempotencyKey: idempotencyKey ?? null,
        },
        include: { event: true },
      });
    });
  }

  async cancelTransactionalBooking(params: {
    bookingId: string;
    userId: string;
  }): Promise<BookingWithEvent> {
    const { bookingId, userId } = params;

    return this.prisma.$transaction(async (tx) => {
      const lockedBookings = await tx.$queryRaw<LockedBookingRow[]>`
        SELECT id, user_id, event_id, tickets, status
        FROM bookings
        WHERE id = ${bookingId}
        FOR UPDATE
      `;

      if (lockedBookings.length === 0) {
        throw new NotFoundException('Booking not found.');
      }

      const bookingRow = lockedBookings[0];
      if (bookingRow.user_id !== userId) {
        throw new ForbiddenException(
          'You do not have permission to cancel this booking.',
        );
      }

      if (bookingRow.status === BookingStatus.CANCELLED) {
        throw new ConflictException('This booking has already been cancelled.');
      }

      const lockedEvents = await tx.$queryRaw<Array<{ id: string; event_date: Date }>>`
        SELECT id, event_date
        FROM events
        WHERE id = ${bookingRow.event_id}
        FOR UPDATE
      `;

      if (lockedEvents.length === 0) {
        throw new NotFoundException('Associated event not found.');
      }

      if (lockedEvents[0].event_date <= new Date()) {
        throw new BadRequestException(
          'Cannot cancel a booking after the event has started.',
        );
      }

      const updatedBooking = await tx.booking.updateMany({
        where: {
          id: bookingId,
          status: BookingStatus.CONFIRMED,
        },
        data: {
          status: BookingStatus.CANCELLED,
        },
      });

      if (updatedBooking.count !== 1) {
        throw new ConflictException('This booking has already been cancelled.');
      }

      await tx.event.update({
        where: { id: bookingRow.event_id },
        data: {
          availableSeats: { increment: bookingRow.tickets },
        },
      });

      return tx.booking.findUniqueOrThrow({
        where: { id: bookingId },
        include: { event: true },
      });
    });
  }
}
