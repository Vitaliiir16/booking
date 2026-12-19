import { NotFoundException } from '@nestjs/common';
import type { EntityManager } from 'typeorm';
import type { LoyaltyTier } from './user-enums.js';

/** What the user row says while it is locked; it cannot change before the transaction ends. */
export interface LockedUser {
  loyaltyTier: LoyaltyTier;
}

/**
 * First lock of every money or place operation of one user (checkout, pass purchase,
 * pass cancellation) and of the admin changing the loyalty tier: lock order is
 * user -> slot -> booking -> membership.
 * FOR NO KEY UPDATE serialises those operations without blocking inserts that only
 * reference the user (sessions, new bookings). Reading the tier from the locked row means
 * a checkout prices and awards points with one tier, whatever an admin does meanwhile.
 */
export async function lockUser(
  manager: EntityManager,
  userId: string,
): Promise<LockedUser> {
  const rows = await manager.query<LockedUser[]>(
    `SELECT loyalty_tier AS "loyaltyTier" FROM users WHERE id = $1 FOR NO KEY UPDATE`,
    [userId],
  );
  const user = rows[0];
  if (!user) throw new NotFoundException('User not found');
  return user;
}
