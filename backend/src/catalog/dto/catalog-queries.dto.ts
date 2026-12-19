import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsISO8601,
  IsOptional,
  IsUUID,
  Matches,
  Max,
  Min,
} from 'class-validator';
import { SPORTS, type Sport } from '../../common/sport.js';
import {
  AGE_CATEGORIES,
  SECTION_LEVELS,
  type AgeCategory,
  type SectionLevel,
} from '../catalog-enums.js';

/** Slot lists are returned in pages of this size, soonest first. */
export const SLOT_PAGE_SIZE = 200;

export class HallQueryDto {
  @IsOptional()
  @IsIn(SPORTS)
  sport?: Sport;

  @IsOptional()
  @IsUUID()
  centerId?: string;
}

export class TrainerQueryDto {
  @IsOptional()
  @IsIn(SPORTS)
  sport?: Sport;
}

export class SectionQueryDto {
  @IsOptional()
  @IsIn(SPORTS)
  sport?: Sport;

  @IsOptional()
  @IsIn(SECTION_LEVELS)
  level?: SectionLevel;

  @IsOptional()
  @IsIn(AGE_CATEGORIES)
  ageCategory?: AgeCategory;

  @IsOptional()
  @IsUUID()
  centerId?: string;
}

export class SlotQueryDto {
  @IsOptional()
  @IsUUID()
  hallId?: string;

  @IsOptional()
  @IsUUID()
  sectionId?: string;

  /** Calendar day in Europe/Kyiv, YYYY-MM-DD. */
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'date must be YYYY-MM-DD' })
  @IsISO8601({ strict: true })
  date?: string;
  /** Number of slots to skip; a full page means the next one may exist. */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100_000)
  offset?: number;
}
