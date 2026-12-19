import { Transform } from 'class-transformer';
import {
  ArrayUnique,
  IsArray,
  IsEmail,
  IsIn,
  IsString,
  Length,
  Matches,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import { SPORTS, type Sport } from '../../common/sport.js';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;
const trimLower = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;

export class UpdateProfileDto {
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @Transform(trim)
  @Length(1, 100)
  name?: string;

  @ValidateIf((_, value) => value !== undefined)
  @Transform(trimLower)
  @IsEmail()
  @MaxLength(254)
  email?: string;

  /** Send null to remove the phone number. */
  @ValidateIf((_, value) => value !== undefined && value !== null)
  @IsString()
  @Transform(trim)
  @Matches(/^\+?[0-9 ()-]{7,20}$/, {
    message: 'phone must be a valid phone number',
  })
  phone?: string | null;

  @ValidateIf((_, value) => value !== undefined)
  @IsArray()
  @ArrayUnique()
  @IsIn(SPORTS, { each: true })
  preferredSports?: Sport[];
}
