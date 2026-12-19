import {
  IsBoolean,
  IsInt,
  IsISO8601,
  IsOptional,
  IsUUID,
  Matches,
  Max,
  Min,
} from 'class-validator';
import { WhenPresent } from '../../common/dto-helpers.js';

const MAX_PRICE_MINOR = 100_000_000;
const WITH_UTC_OFFSET = /(Z|[+-]\d{2}:\d{2})$/;
const OFFSET_MESSAGE = 'must be an ISO 8601 timestamp with a UTC offset';

export class CreateSlotDto {
  @IsUUID()
  hallId: string;

  /** Omit to rent the whole hall (capacity must be 1). */
  @IsOptional()
  @IsUUID()
  sectionId?: string;

  /** ISO 8601 with offset, for example 2026-12-21T18:00:00+02:00. */
  @IsISO8601({ strict: true, strictSeparator: true })
  @Matches(WITH_UTC_OFFSET, { message: `startsAt ${OFFSET_MESSAGE}` })
  startsAt: string;

  @IsISO8601({ strict: true, strictSeparator: true })
  @Matches(WITH_UTC_OFFSET, { message: `endsAt ${OFFSET_MESSAGE}` })
  endsAt: string;

  @IsInt()
  @Min(1)
  @Max(1000)
  capacity: number;

  /** Price of one place in kopiykas; 0 makes the slot free. */
  @IsInt()
  @Min(0)
  @Max(MAX_PRICE_MINOR)
  priceMinor: number;
}

/** Time, hall and section are fixed: deactivate the slot and create a new one. */
export class UpdateSlotDto {
  @WhenPresent()
  @IsInt()
  @Min(1)
  @Max(1000)
  capacity?: number;

  @WhenPresent()
  @IsInt()
  @Min(0)
  @Max(MAX_PRICE_MINOR)
  priceMinor?: number;

  @WhenPresent()
  @IsBoolean()
  active?: boolean;
}
