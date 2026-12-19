import { Transform } from 'class-transformer';
import { IsBoolean, IsIn, IsString, IsUUID, Length } from 'class-validator';
import { trim, WhenPresent } from '../../common/dto-helpers.js';
import { SPORTS, type Sport } from '../../common/sport.js';

export class CreateHallDto {
  @IsUUID()
  centerId: string;

  @IsString()
  @Transform(trim)
  @Length(1, 100)
  name: string;

  @IsIn(SPORTS)
  sport: Sport;
}

/** Centre and sport are fixed after creation: sections and slots rely on them. */
export class UpdateHallDto {
  @WhenPresent()
  @IsString()
  @Transform(trim)
  @Length(1, 100)
  name?: string;

  @WhenPresent()
  @IsBoolean()
  active?: boolean;
}
