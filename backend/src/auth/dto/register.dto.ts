import { Transform } from 'class-transformer';
import { IsString, Length } from 'class-validator';
import { NewPassword, NormalisedEmail } from './password-policy.js';

export class RegisterDto {
  @NormalisedEmail()
  email: string;

  @NewPassword()
  password: string;

  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(1, 100)
  name: string;
}
