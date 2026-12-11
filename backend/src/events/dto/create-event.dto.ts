import { EventCategory } from '@prisma/client';
import { Transform } from 'class-transformer';
import {
  IsDateString,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class CreateEventDto {
  @IsString()
  @IsNotEmpty({ message: 'Event code is required.' })
  @MinLength(2)
  @MaxLength(32)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  eventCode!: string;

  @IsString()
  @IsNotEmpty({ message: 'Event name is required.' })
  @MinLength(2)
  @MaxLength(150)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  name!: string;

  @IsString()
  @IsNotEmpty({ message: 'Venue is required.' })
  @MinLength(2)
  @MaxLength(150)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  venue!: string;

  @IsEnum(EventCategory, {
    message: 'Category must be CONCERT, CONFERENCE, SPORTS, or THEATRE.',
  })
  category!: EventCategory;

  @IsString()
  @IsNotEmpty({ message: 'Description is required.' })
  @MinLength(5)
  @MaxLength(3000)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  description!: string;

  @IsDateString({}, { message: 'Event date must be a valid ISO-8601 date.' })
  eventDate!: string;

  @IsNumber(
    { maxDecimalPlaces: 2 },
    { message: 'Ticket price must be a valid amount with up to 2 decimals.' },
  )
  @Min(0, { message: 'Ticket price cannot be negative.' })
  @Max(99999999.99, { message: 'Ticket price exceeds maximum supported value.' })
  ticketPrice!: number;

  @IsInt({ message: 'Total seats must be a whole number.' })
  @Min(1, { message: 'Total seats must be at least 1.' })
  @Max(1000000, { message: 'Total seats exceeds maximum supported capacity.' })
  totalSeats!: number;

  @IsString()
  @IsNotEmpty({ message: 'Image URL is required.' })
  @Matches(/^(https?:\/\/.+|\/images\/.+)$/, {
    message: 'Image URL must be an HTTP(S) URL or a valid /images/ path.',
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  imageUrl!: string;
}
