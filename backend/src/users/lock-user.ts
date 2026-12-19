import type { EntityManager } from 'typeorm';

/**
 * First lock of every money or place operation of one user (checkout, pass purchase,
 * pass cancellation): lock order is user -> slot -> booking -> membership.
 * FOR NO KEY UPDATE serialises those operations without blocking inserts that only
 * reference the user (sessions, new bookings).
 */
export async function lockUser(
  manager: EntityManager,
  userId: string,
): Promise<void> {
  await manager.query('SELECT id FROM users WHERE id = $1 FOR NO KEY UPDATE', [
    userId,
  ]);
}
