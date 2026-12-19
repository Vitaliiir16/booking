import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import {
  ApiBadRequestResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import { AdminPolicy } from '../auth/admin.policy.js';
import { AdminBookingsService } from './admin-bookings.service.js';
import { AdminBookingsQueryDto } from './dto/admin-booking-queries.dto.js';
import {
  AdminBookingDetailDto,
  AdminBookingsPageDto,
} from './dto/admin-booking.dto.js';

/** Read-only: there is deliberately no way to change a booking, a payment or bonus points here. */
@ApiTags('admin')
@Controller('admin/bookings')
export class AdminBookingsController {
  constructor(private readonly bookings: AdminBookingsService) {}

  @Can(AdminPolicy, 'manage')
  @Get()
  @ApiOkResponse({
    type: AdminBookingsPageDto,
    description:
      'One page (50) of bookings of all customers, newest first; from/to are Europe/Kyiv training days, total counts all matches',
  })
  @ApiBadRequestResponse({ description: 'Invalid filter' })
  @ApiForbiddenResponse({ description: 'Administrator role required' })
  list(@Query() query: AdminBookingsQueryDto): Promise<AdminBookingsPageDto> {
    return this.bookings.list(query);
  }

  @Can(AdminPolicy, 'manage')
  @Get(':id')
  @ApiOkResponse({
    type: AdminBookingDetailDto,
    description:
      'The booking with its customer, every payment attempt, the pass that paid and the bonus entry',
  })
  @ApiNotFoundResponse({ description: 'No such booking' })
  @ApiForbiddenResponse({ description: 'Administrator role required' })
  getOne(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<AdminBookingDetailDto> {
    return this.bookings.getOne(id);
  }
}
