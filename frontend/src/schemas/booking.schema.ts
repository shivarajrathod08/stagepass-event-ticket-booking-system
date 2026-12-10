import { z } from 'zod';

export const createBookingSchema = (maxAvailableSeats: number) =>
  z.object({
    tickets: z.coerce
      .number({ invalid_type_error: 'Enter a valid whole number.' })
      .int('Ticket quantity must be a whole number.')
      .min(1, 'Select at least 1 ticket.')
      .max(
        Math.max(1, maxAvailableSeats),
        `Only ${maxAvailableSeats} seat(s) available.`,
      ),
  });

export type BookingFormValues = {
  tickets: number;
};
