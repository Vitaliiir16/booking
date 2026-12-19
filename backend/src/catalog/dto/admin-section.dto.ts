import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsString,
  IsUUID,
  Length,
  MaxLength,
} from 'class-validator';
import { trim, WhenPresent } from '../../common/dto-helpers.js';
import { SPORTS, type Sport } from '../../common/sport.js';
import {
  AGE_CATEGORIES,
  SECTION_LEVELS,
  type AgeCategory,
  type SectionLevel,
} from '../catalog-enums.js';

export class CreateSectionDto {
  @IsUUID()
  hallId: string;

  @IsUUID()
  trainerId: string;

  @IsString()
  @Transform(trim)
  @Length(1, 100)
  name: string;

  @IsString()
  @Transform(trim)
  @MaxLength(2000)
  description: string;

  @IsIn(SPORTS)
  sport: Sport;

  @IsIn(SECTION_LEVELS)
  level: SectionLevel;

  @IsIn(AGE_CATEGORIES)
  ageCategory: AgeCategory;
}

/** Hall, trainer and sport are fixed after creation: slots copy them. */
export class UpdateSectionDto {
  @WhenPresent()
  @IsString()
  @Transform(trim)
  @Length(1, 100)
  name?: string;

  @WhenPresent()
  @IsString()
  @Transform(trim)
  @MaxLength(2000)
  description?: string;

  @WhenPresent()
  @IsIn(SECTION_LEVELS)
  level?: SectionLevel;

  @WhenPresent()
  @IsIn(AGE_CATEGORIES)
  ageCategory?: AgeCategory;

  @WhenPresent()
  @IsBoolean()
  active?: boolean;
}
