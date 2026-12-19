import { Transform } from 'class-transformer';
import {
  ArrayNotEmpty,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsIn,
  IsString,
  Length,
  MaxLength,
} from 'class-validator';
import { trim, WhenPresent } from '../../common/dto-helpers.js';
import { SPORTS, type Sport } from '../../common/sport.js';

export class CreateTrainerDto {
  @IsString()
  @Transform(trim)
  @Length(1, 100)
  name: string;

  @IsString()
  @Transform(trim)
  @MaxLength(2000)
  bio: string;

  @IsArray()
  @ArrayNotEmpty()
  @ArrayUnique()
  @IsIn(SPORTS, { each: true })
  sports: Sport[];
}

/** Sports are fixed after creation: sections rely on them. */
export class UpdateTrainerDto {
  @WhenPresent()
  @IsString()
  @Transform(trim)
  @Length(1, 100)
  name?: string;

  @WhenPresent()
  @IsString()
  @Transform(trim)
  @MaxLength(2000)
  bio?: string;

  @WhenPresent()
  @IsBoolean()
  active?: boolean;
}
