export const USER_ROLES = ['CUSTOMER', 'ADMIN'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const LOYALTY_TIERS = ['STANDARD', 'PREMIUM', 'CORPORATE'] as const;
export type LoyaltyTier = (typeof LOYALTY_TIERS)[number];
