import { z } from 'zod';

export const eventFormSchema = z.object({
  eventCode: z
    .string()
    .trim()
    .min(2, 'Event code must be at least 2 characters.')
    .max(32, 'Event code must not exceed 32 characters.'),
  name: z
    .string()
    .trim()
    .min(2, 'Event name must be at least 2 characters.')
    .max(150, 'Event name must not exceed 150 characters.'),
  venue: z
    .string()
    .trim()
    .min(2, 'Venue must be at least 2 characters.')
    .max(150, 'Venue must not exceed 150 characters.'),
  category: z.enum(['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE'], {
    errorMap: () => ({ message: 'Select a valid event category.' }),
  }),
  eventDate: z
    .string()
    .trim()
    .min(1, 'Event date and time are required.')
    .refine((value) => Number.isFinite(Date.parse(value)), {
      message: 'Enter a valid event date and time.',
    }),
  ticketPrice: z.coerce
    .number({ invalid_type_error: 'Ticket price must be a number.' })
    .min(0, 'Ticket price cannot be negative.')
    .max(99999999.99, 'Ticket price must not exceed 99,999,999.99.'),
  totalSeats: z.coerce
    .number({ invalid_type_error: 'Total seats must be a number.' })
    .int('Total seats must be a whole number.')
    .min(1, 'Total seats must be at least 1.')
    .max(1000000, 'Total seats must not exceed 1,000,000.'),
  imageUrl: z
    .string()
    .trim()
    .regex(
      /^(https?:\/\/.+|\/images\/.+)$/,
      'Enter an HTTP(S) URL or /images/ asset path.',
    ),
  description: z
    .string()
    .trim()
    .min(5, 'Description must be at least 5 characters.')
    .max(3000, 'Description must not exceed 3000 characters.'),
});

export type EventFormValues = z.infer<typeof eventFormSchema>;

export const addSeatsSchema = z.object({
  seats: z.coerce
    .number({ invalid_type_error: 'Enter a valid whole number of seats.' })
    .int('Seats must be a whole number.')
    .min(1, 'Must add at least 1 seat.')
    .max(1000000, 'Cannot add more than 1,000,000 seats at once.'),
});

export type AddSeatsFormValues = z.infer<typeof addSeatsSchema>;
