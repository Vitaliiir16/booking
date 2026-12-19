import type { ScheduleSlot } from '../catalog/schedule-slot.entity.js';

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
