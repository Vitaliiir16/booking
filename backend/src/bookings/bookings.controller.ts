import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { PaymentDeclinedException } from '../payments/payment-declined.exception.js';
import { PaymentDto } from '../payments/dto/payment-response.dto.js';
import { BookingsService } from './bookings.service.js';
import { CheckoutFacade } from './checkout/checkout.facade.js';
import { MyBookingsQueryDto } from './dto/booking-queries.dto.js';
import { BookingDto } from './dto/booking-responses.dto.js';
import { CheckoutDto, CheckoutResultDto } from './dto/checkout.dto.js';
import { CreateBookingDto } from './dto/create-booking.dto.js';
import { QuoteDto } from './dto/quote.dto.js';

/** Every route needs a signed-in user and only ever touches that user's bookings. */
@ApiTags('bookings')
@Controller('bookings')
export class BookingsController {
  constructor(
    private readonly bookings: BookingsService,
    private readonly checkoutFacade: CheckoutFacade,
  ) {}

  @Can.Anyone()
  @Post()
  @ApiCreatedResponse({ type: BookingDto, description: 'A PENDING booking' })
  @ApiBadRequestResponse({ description: 'slotId is not a UUID' })
  @ApiNotFoundResponse({ description: 'Slot not found' })
  @ApiConflictResponse({
    description:
      'The slot started, is unavailable or full, the user already has a booking for it, or has a confirmed booking at the same time',
  })
  async create(
    @CurrentUser('id') userId: string,
    @Body() dto: CreateBookingDto,
  ): Promise<BookingDto> {
    return BookingDto.from(
      await this.bookings.create(userId, dto.slotId),
      new Date(),
    );
  }

  @Can.Anyone()
  @Get('me')
  @ApiOkResponse({
    type: [BookingDto],
    description:
      'Own bookings including cancelled ones, newest first, 200 per page (offset query)',
  })
  async mine(
    @CurrentUser('id') userId: string,
    @Query() query: MyBookingsQueryDto,
  ): Promise<BookingDto[]> {
    const now = new Date();
    return (await this.bookings.list(userId, query)).map((b) =>
      BookingDto.from(b, now),
    );
  }

  @Can.Anyone()
  @Get(':id')
  @ApiOkResponse({ type: BookingDto })
  @ApiNotFoundResponse({ description: 'No such booking of this user' })
  async one(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<BookingDto> {
    return BookingDto.from(await this.bookings.getMine(userId, id), new Date());
  }

  @Can.Anyone()
  @Get(':id/quote')
  @ApiOkResponse({
    type: QuoteDto,
    description:
      'Price and points of a pending booking for the signed-in customer card; checkout calculates again',
  })
  @ApiNotFoundResponse({ description: 'No such booking of this user' })
  @ApiConflictResponse({ description: 'The booking is not PENDING' })
  quote(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<QuoteDto> {
    return this.checkoutFacade.quote(userId, id);
  }

  @Can.Anyone()
  @Post(':id/cancel')
  @HttpCode(200)
  @ApiOkResponse({ type: BookingDto })
  @ApiNotFoundResponse({ description: 'No such booking of this user' })
  @ApiConflictResponse({
    description: 'Only a PENDING booking can be cancelled',
  })
  async cancel(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<BookingDto> {
    return BookingDto.from(await this.bookings.cancel(userId, id), new Date());
  }

  @Can.Anyone()
  @Post(':id/checkout')
  @HttpCode(200)
  @ApiOkResponse({
    type: CheckoutResultDto,
    description:
      'The booking is CONFIRMED. Repeating the call returns the same result without a second charge or pass visit.',
  })
  @ApiResponse({
    status: 402,
    description:
      'The simulated payment was declined; the attempt is recorded and the booking stays PENDING',
  })
  @ApiBadRequestResponse({
    description: 'Funding missing for a priced booking, or invalid body',
  })
  @ApiNotFoundResponse({ description: 'No such booking of this user' })
  @ApiConflictResponse({
    description:
      'Booking cancelled, slot started or unavailable, no free place, overlapping confirmed booking, no usable pass, or the price differs from expectedPriceMinor (nothing is taken)',
  })
  async checkout(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CheckoutDto,
  ): Promise<CheckoutResultDto> {
    const result = await this.checkoutFacade.checkout(userId, id, dto);
    if (result.outcome === 'DECLINED')
      throw new PaymentDeclinedException(result.payment);
    return {
      booking: BookingDto.from(result.booking, new Date()),
      payment: result.payment ? PaymentDto.from(result.payment) : null,
    };
  }
}
