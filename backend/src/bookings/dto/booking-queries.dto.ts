import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';
import { BOOKING_STATUSES, type BookingStatus } from '../booking-enums.js';

/** The booking history is returned in pages of this size, newest first. */
export const BOOKING_PAGE_SIZE = 200;

export class MyBookingsQueryDto {
  @IsOptional()
  @IsIn(BOOKING_STATUSES)
  status?: BookingStatus;

  /** Number of bookings to skip; a full page means the next one may exist. */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100_000)
  offset?: number;
}
