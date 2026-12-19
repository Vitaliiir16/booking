import { Transform, Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { trim } from '../../common/dto-helpers.js';
import {
  LOYALTY_TIERS,
  USER_ROLES,
  type LoyaltyTier,
  type UserRole,
} from '../user-enums.js';

/** The admin user list is returned in pages of this size, newest account first. */
export const USER_PAGE_SIZE = 50;

export class AdminUsersQueryDto {
  /** Part of the name or the e-mail, any case. */
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(100)
  search?: string;

  @IsOptional()
  @IsIn(USER_ROLES)
  role?: UserRole;

  @IsOptional()
  @IsIn(LOYALTY_TIERS)
  tier?: LoyaltyTier;

  /** Number of users to skip. */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(1_000_000)
  offset?: number;
}
