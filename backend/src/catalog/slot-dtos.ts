import type { SlotBookingsService } from '../bookings/slot-bookings.service.js';
import { SlotDto } from './dto/catalog-responses.dto.js';
import type { ScheduleSlot } from './schedule-slot.entity.js';

export async function toSlotDtos(
  slots: ScheduleSlot[],
  bookings: SlotBookingsService,
): Promise<SlotDto[]> {
  const free = await bookings.freePlaces(slots);
  return slots.map((slot) =>
    SlotDto.from(slot, free.get(slot.id) ?? slot.capacity),
  );
}

export async function toSlotDto(
  slot: ScheduleSlot,
  bookings: SlotBookingsService,
): Promise<SlotDto> {
  const [dto] = await toSlotDtos([slot], bookings);
  return dto as SlotDto;
}
