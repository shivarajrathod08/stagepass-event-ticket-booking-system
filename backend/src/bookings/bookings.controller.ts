import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface';
import { BookingsService } from './bookings.service';
import { BookingResponse } from './dto/booking-response.dto';
import { CreateBookingDto } from './dto/create-booking.dto';

@Controller('events')
export class EventBookingController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Post(':id/book')
  @UseGuards(JwtAuthGuard)
  async bookEvent(
    @Param('id', ParseUUIDPipe) eventId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateBookingDto,
    @Headers('idempotency-key') idempotencyKey?: string,
  ): Promise<BookingResponse> {
    return this.bookingsService.bookTickets({
      userId: user.id,
      eventId,
      tickets: dto.tickets,
      idempotencyKey: idempotencyKey?.trim() || undefined,
    });
  }
}

@Controller('bookings')
@UseGuards(JwtAuthGuard)
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Get('me')
  async getMyBookings(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<BookingResponse[]> {
    return this.bookingsService.getMyBookings(user.id);
  }

  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  async cancelBooking(
    @Param('id', ParseUUIDPipe) bookingId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<BookingResponse> {
    return this.bookingsService.cancelBooking({
      bookingId,
      userId: user.id,
    });
  }
}
