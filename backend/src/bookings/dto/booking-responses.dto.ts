import type { Sport } from '../../common/sport.js';
import type { Booking } from '../booking.entity.js';
import type { BookingStatus, CancelReason, Funding } from '../booking-enums.js';
import { isOpenForBooking } from '../slot-rules.js';

export class BookingSlotDto {
  id: string;
  startsAt: Date;
  endsAt: Date;
  /**
   * Price of one place in kopiykas (UAH): the slot's current price while the booking is
   * not confirmed, the price fixed at confirmation afterwards.
   */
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
  /** How a confirmed booking was covered; null before confirmation. */
  funding: Funding | null;
  /** The pass that paid, only with funding PASS. */
  membershipId: string | null;
  /** Loyalty points awarded at confirmation (the card tier decides how many); null before. */
  pointsAwarded: number | null;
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
      funding: booking.funding,
      membershipId: booking.membershipId,
      pointsAwarded: booking.pointsAwarded,
      slot: {
        id: slot.id,
        startsAt: slot.startsAt,
        endsAt: slot.endsAt,
        priceMinor: booking.priceMinor ?? slot.priceMinor,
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
