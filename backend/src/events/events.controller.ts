import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { AddSeatsDto } from './dto/add-seats.dto';
import { CreateEventDto } from './dto/create-event.dto';
import {
  EventResponse,
  PaginatedEventsResponse,
} from './dto/event-response.dto';
import { ListEventsQueryDto, SearchEventsQueryDto } from './dto/search-events.dto';
import { UpdateEventDto } from './dto/update-event.dto';
import { EventsService } from './events.service';

@Controller('events')
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Get()
  async listUpcoming(
    @Query() query: ListEventsQueryDto,
  ): Promise<PaginatedEventsResponse> {
    return this.eventsService.listUpcoming(query);
  }

  @Get('search')
  async searchUpcoming(
    @Query() query: SearchEventsQueryDto,
  ): Promise<PaginatedEventsResponse> {
    return this.eventsService.searchUpcoming(query);
  }

  @Get('admin/all')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  async listAllForAdmin(
    @Query() query: ListEventsQueryDto,
  ): Promise<PaginatedEventsResponse> {
    return this.eventsService.listAllForAdmin(query);
  }

  @Get(':id')
  async getById(@Param('id', ParseUUIDPipe) id: string): Promise<EventResponse> {
    return this.eventsService.getById(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  async create(@Body() dto: CreateEventDto): Promise<EventResponse> {
    return this.eventsService.create(dto);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateEventDto,
  ): Promise<EventResponse> {
    return this.eventsService.update(id, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  async delete(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<{ deleted: boolean; id: string }> {
    return this.eventsService.delete(id);
  }

  @Post(':id/add-seats')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  async addSeats(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AddSeatsDto,
  ): Promise<EventResponse> {
    return this.eventsService.addSeats(id, dto.seats);
  }
}
