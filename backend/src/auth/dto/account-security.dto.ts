import { ApiProperty } from '@nestjs/swagger';
import { UserProfileDto } from '../../users/dto/user-profile.dto.js';
import {
  EnteredPassword,
  NewPassword,
  NormalisedEmail,
  RecoveryKeyInput,
} from './password-policy.js';

export class ResetPasswordDto {
  @NormalisedEmail()
  email: string;

  @ApiProperty({
    example: '8F2C-A91D-3B7E-4C05-92AA-17D3-E6B8-0F41',
    description: 'Any case; dashes and spaces between the groups are optional',
  })
  @RecoveryKeyInput()
  recoveryKey: string;

  @NewPassword()
  newPassword: string;
}

export class ChangePasswordDto {
  @EnteredPassword()
  currentPassword: string;

  @NewPassword()
  newPassword: string;
}

export class CurrentPasswordDto {
  @EnteredPassword()
  currentPassword: string;
}

/** The only responses that carry a key. They are never cached and the key cannot be read again. */
export class RecoveryKeyDto {
  @ApiProperty({ example: '8F2C-A91D-3B7E-4C05-92AA-17D3-E6B8-0F41' })
  recoveryKey: string;
}

export class RegisteredDto extends RecoveryKeyDto {
  user: UserProfileDto;
}

export class IssuedRecoveryKeyDto extends RecoveryKeyDto {
  createdAt: Date;
}

/** Whether a key exists and since when. Never the key or its hash. */
export class RecoveryKeyStatusDto {
  exists: boolean;
  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  createdAt: Date | null;
}
