import { IsInt, Max, Min } from 'class-validator';

export class AddSeatsDto {
  @IsInt({ message: 'Seats must be a whole number.' })
  @Min(1, { message: 'Seats to add must be at least 1.' })
  @Max(1000000, { message: 'Seats to add exceeds the maximum allowed limit.' })
  seats!: number;
}
