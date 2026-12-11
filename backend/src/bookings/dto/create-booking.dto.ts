import { IsInt, Max, Min } from 'class-validator';

export class CreateBookingDto {
  @IsInt({ message: 'Ticket quantity must be a whole number.' })
  @Min(1, { message: 'Ticket quantity must be at least 1.' })
  @Max(1000000, { message: 'Ticket quantity exceeds the maximum allowed limit.' })
  tickets!: number;
}
