import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsISO8601,
  IsOptional,
  IsString,
  Length,
  Matches,
  MaxLength,
} from 'class-validator';
import { trim, WhenPresent } from '../../common/dto-helpers.js';
import { SPORTS, type Sport } from '../../common/sport.js';
import type { Promotion } from '../promotion.entity.js';

const WITH_UTC_OFFSET = /(Z|[+-]\d{2}:\d{2})$/;
const OFFSET_MESSAGE = 'must be an ISO 8601 timestamp with a UTC offset';

export class CreatePromotionDto {
  @IsString()
  @Transform(trim)
  @Length(1, 120)
  title: string;

  @IsString()
  @Transform(trim)
  @MaxLength(2000)
  description: string;

  /** Omit for a promotion that is meant for every customer. Fixed after creation. */
  @IsOptional()
  @IsIn(SPORTS)
  sport?: Sport;

  /** ISO 8601 with offset, for example 2026-12-21T18:00:00+02:00. */
  @IsISO8601({ strict: true, strictSeparator: true })
  @Matches(WITH_UTC_OFFSET, { message: `startsAt ${OFFSET_MESSAGE}` })
  startsAt: string;

  @IsISO8601({ strict: true, strictSeparator: true })
  @Matches(WITH_UTC_OFFSET, { message: `endsAt ${OFFSET_MESSAGE}` })
  endsAt: string;
}

export class UpdatePromotionDto {
  @WhenPresent()
  @IsString()
  @Transform(trim)
  @Length(1, 120)
  title?: string;

  @WhenPresent()
  @IsString()
  @Transform(trim)
  @MaxLength(2000)
  description?: string;

  @WhenPresent()
  @IsISO8601({ strict: true, strictSeparator: true })
  @Matches(WITH_UTC_OFFSET, { message: `startsAt ${OFFSET_MESSAGE}` })
  startsAt?: string;

  @WhenPresent()
  @IsISO8601({ strict: true, strictSeparator: true })
  @Matches(WITH_UTC_OFFSET, { message: `endsAt ${OFFSET_MESSAGE}` })
  endsAt?: string;

  @WhenPresent()
  @IsBoolean()
  active?: boolean;
}

/** What an administrator sees: drafts, inactive and ended promotions too. */
export class PromotionDto {
  id: string;
  title: string;
  description: string;
  /** Null = every customer. */
  sport: Sport | null;
  startsAt: Date;
  endsAt: Date;
  active: boolean;
  /** Null while the promotion is a draft. */
  publishedAt: Date | null;

  static from(promotion: Promotion): PromotionDto {
    return {
      id: promotion.id,
      title: promotion.title,
      description: promotion.description,
      sport: promotion.sport,
      startsAt: promotion.startsAt,
      endsAt: promotion.endsAt,
      active: promotion.active,
      publishedAt: promotion.publishedAt,
    };
  }
}
