import { IsInt, Min } from 'class-validator';

export class CreateBookingDto {
  @IsInt({ message: 'Ticket quantity must be a whole number.' })
  @Min(1, { message: 'Ticket quantity must be at least 1.' })
  tickets!: number;
}
