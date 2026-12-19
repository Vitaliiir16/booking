import { ConflictException } from '@nestjs/common';
import type { ScheduleSlot } from '../catalog/schedule-slot.entity.js';

/** The slot with everything above it that decides whether it can be booked. */
export const SLOT_RELATIONS = {
  hall: { center: true },
  section: true,
  trainer: true,
} as const;

/**
 * A slot can be booked while it is in the future and everything above it is active.
 * Same rule as the public catalogue (CatalogQueryService.listSlots), written for a
 * slot loaded with hall + centre, section and trainer.
 */
export function isOpenForBooking(slot: ScheduleSlot, now: Date): boolean {
  const sectionOk =
    !slot.section || (slot.section.active && slot.trainer?.active === true);
  return (
    slot.active &&
    slot.startsAt > now &&
    slot.hall.active &&
    slot.hall.center.active &&
    sectionOk
  );
}

/** 409 unless the slot can be booked now; used by booking creation and by checkout. */
export function assertBookable(slot: ScheduleSlot, now: Date): void {
  if (slot.startsAt <= now)
    throw new ConflictException('The slot has already started');
  if (!isOpenForBooking(slot, now))
    throw new ConflictException('The slot is no longer available');
}
