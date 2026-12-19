import type { Sport } from '../../common/sport.js';
import type { Booking } from '../booking.entity.js';
import type { BookingStatus, CancelReason } from '../booking-enums.js';
import { isOpenForBooking } from '../slot-rules.js';

export class BookingSlotDto {
  id: string;
  startsAt: Date;
  endsAt: Date;
  /** Current price of one place in kopiykas (UAH); the final price is fixed at checkout. */
  priceMinor: number;
  hallId: string;
  hallName: string;
  centerName: string;
  sectionId: string | null;
  sectionName: string | null;
  sport: Sport;
  trainerName: string | null;
  /** False once the slot started or the slot, hall, centre, section or trainer was deactivated. */
  open: boolean;
}

export class BookingDto {
  id: string;
  status: BookingStatus;
  cancelReason: CancelReason | null;
  createdAt: Date;
  confirmedAt: Date | null;
  cancelledAt: Date | null;
  slot: BookingSlotDto;

  /** Needs the booking loaded with its slot, hall + centre, section and trainer. */
  static from(booking: Booking, now: Date): BookingDto {
    const slot = booking.slot;
    return {
      id: booking.id,
      status: booking.status,
      cancelReason: booking.cancelReason,
      createdAt: booking.createdAt,
      confirmedAt: booking.confirmedAt,
      cancelledAt: booking.cancelledAt,
      slot: {
        id: slot.id,
        startsAt: slot.startsAt,
        endsAt: slot.endsAt,
        priceMinor: slot.priceMinor,
        hallId: slot.hallId,
        hallName: slot.hall.name,
        centerName: slot.hall.center.name,
        sectionId: slot.sectionId,
        sectionName: slot.section?.name ?? null,
        sport: slot.hall.sport,
        trainerName: slot.trainer?.name ?? null,
        open: isOpenForBooking(slot, now),
      },
    };
  }
}
