import type { EntityManager } from 'typeorm';

/**
 * True when the user already has a CONFIRMED booking that overlaps the given time
 * (adjacent times do not overlap). Checkout calls this after locking the user row;
 * the exclusion constraint on bookings is the backstop.
 */
export async function hasConfirmedOverlap(
  manager: EntityManager,
  userId: string,
  startsAt: Date,
  endsAt: Date,
): Promise<boolean> {
  const rows = await manager.query<unknown[]>(
    `SELECT 1 FROM bookings
     WHERE user_id = $1 AND status = 'CONFIRMED'
       AND slot_starts_at < $3 AND slot_ends_at > $2
     LIMIT 1`,
    [userId, startsAt, endsAt],
  );
  return rows.length > 0;
}
