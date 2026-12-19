import { IsBoolean, IsString, Length } from 'class-validator';
import { Transform } from 'class-transformer';
import { trim, WhenPresent } from '../../common/dto-helpers.js';

export class CreateCenterDto {
  @IsString()
  @Transform(trim)
  @Length(1, 100)
  name: string;

  @IsString()
  @Transform(trim)
  @Length(1, 200)
  address: string;
}

export class UpdateCenterDto {
  @WhenPresent()
  @IsString()
  @Transform(trim)
  @Length(1, 100)
  name?: string;

  @WhenPresent()
  @IsString()
  @Transform(trim)
  @Length(1, 200)
  address?: string;

  @WhenPresent()
  @IsBoolean()
  active?: boolean;
}
