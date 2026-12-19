import { ConflictException } from '@nestjs/common';
import type { EntityManager } from 'typeorm';
import type { ScheduleSlot } from './schedule-slot.entity.js';

type ParentTable = 'sports_centers' | 'halls' | 'trainers';

/** An item the one being activated hangs under: its label for the message, table and id. */
export interface ActivationParent {
  label: string;
  table: ParentTable;
  id: string;
}

/**
 * An item can be switched on again only while everything above it is active, the same
 * rule that creation follows. Each parent row is read FOR SHARE: an admin deactivating
 * that parent at the same moment updates the row, so one of the two waits for the other
 * and the loser sees the committed state (409 here, or the parent turned off a moment
 * after this item came on, which is the ordinary "parent off, child keeps its flag" case).
 * Call inside the transaction that performs the update. Table names come from the
 * closed union above, never from a request.
 */
export async function assertParentsActive(
  manager: EntityManager,
  parents: ActivationParent[],
): Promise<void> {
  for (const { label, table, id } of parents) {
    const rows = await manager.query<{ active: boolean }[]>(
      `SELECT active FROM ${table} WHERE id = $1 FOR SHARE`,
      [id],
    );
    if (!rows[0]?.active)
      throw new ConflictException(`Cannot activate: the ${label} is inactive`);
  }
}

/**
 * Same rule for a slot that is already loaded with hall + centre, section and trainer
 * after its row lock (see SlotBookingsService.lockSlotWithParents): the lock keeps
 * those parents from being deactivated, so no extra row lock is needed.
 */
export function assertSlotParentsActive(slot: ScheduleSlot): void {
  const inactive =
    (!slot.hall.center.active && 'centre') ||
    (!slot.hall.active && 'hall') ||
    (slot.section && !slot.section.active && 'section') ||
    (slot.trainer && !slot.trainer.active && 'trainer');
  if (inactive)
    throw new ConflictException(`Cannot activate: the ${inactive} is inactive`);
}
