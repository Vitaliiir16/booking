import type { EntityManager } from 'typeorm';

/**
 * Serialises everything that puts a slot into the overlap exclusion constraints of its
 * hall and its trainer (creating a slot, activating it again). Without it two overlapping
 * inserts both add their index entry, each then waits for the other and PostgreSQL ends
 * one with deadlock_detected (40P01). The loser now waits here and gets the ordinary
 * exclusion violation (23P01 -> 409) once the winner has committed.
 *
 * Call it first in the transaction, before any row lock: the keys are locked in sorted
 * order, so two writers never wait for each other, and no other operation takes advisory
 * locks, so there is no cycle with the row locks of checkout or admin deactivation.
 */
export async function lockSlotOwners(
  manager: EntityManager,
  hallId: string,
  trainerId: string | null,
): Promise<void> {
  const keys = [...new Set([hallId, trainerId])]
    .filter((key): key is string => key !== null)
    .sort();
  for (const key of keys)
    await manager.query(
      'SELECT pg_advisory_xact_lock(hashtextextended($1, 0))',
      [key],
    );
}
