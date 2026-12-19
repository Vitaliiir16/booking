export const MEMBERSHIP_TYPES = ['SINGLE', 'MONTHLY', 'CORPORATE'] as const;
export type MembershipType = (typeof MEMBERSHIP_TYPES)[number];

export const MEMBERSHIP_STATUSES = ['ACTIVE', 'CANCELLED'] as const;
export type MembershipStatus = (typeof MEMBERSHIP_STATUSES)[number];

/** What the customer sees: expiry and used-up visits are derived, not stored. */
export type PassState = 'ACTIVE' | 'USED_UP' | 'EXPIRED' | 'CANCELLED';
