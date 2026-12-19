import type { Sport } from '../../common/sport.js';
import type { LoyaltyTier, UserRole } from '../user-enums.js';
import type { User } from '../user.entity.js';

export class UserProfileDto {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  role: UserRole;
  loyaltyTier: LoyaltyTier;
  preferredSports: Sport[];
  hasAvatar: boolean;
  createdAt: Date;

  static from(user: User): UserProfileDto {
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      phone: user.phone,
      role: user.role,
      loyaltyTier: user.loyaltyTier,
      preferredSports: user.preferredSports,
      hasAvatar: user.avatarMime !== null,
      createdAt: user.createdAt,
    };
  }
}

/** One page of the admin user list; `total` counts every user that matches the filters. */
export class AdminUsersPageDto {
  items: UserProfileDto[];
  total: number;
}
