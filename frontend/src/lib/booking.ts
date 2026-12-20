import type { Booking } from '../api/bookings';
import { formatPrice } from './format';

/**
 * How a confirmed booking was funded; null before confirmation. "Pass" never says "one visit":
 * a monthly pass is unlimited, and the booking does not know which kind it used.
 */
export function fundingText(booking: Pick<Booking, 'funding'>): string | null {
  switch (booking.funding) {
    case 'FREE':
      return 'Free place';
    case 'PASS':
      return 'Covered by a pass';
    case 'PAYMENT':
      return 'Simulated payment';
    case null:
      return null;
  }
}

/** What the customer actually paid. The price is a separate fact: a pass or a free place covers it. */
export function chargedText(booking: Pick<Booking, 'funding' | 'slot'>): string | null {
  switch (booking.funding) {
    case 'PAYMENT':
      return `${formatPrice(booking.slot.priceMinor)} by simulated payment`;
    case 'PASS':
      return 'Nothing, covered by a pass';
    case 'FREE':
      return 'Nothing, the place is free';
    case null:
      return null;
  }
}

/**
 * The price line of a booking in a list. A confirmed booking says how the price was covered, so a
 * pass-covered booking is not read as a payment: the money paid is only ever the PAYMENT case.
 */
export function priceLineText(booking: Pick<Booking, 'status' | 'funding' | 'slot'>): string {
  const price = formatPrice(booking.slot.priceMinor);
  if (booking.status !== 'CONFIRMED') return price;
  switch (booking.funding) {
    case 'PAYMENT':
      return `${price} paid`;
    case 'PASS':
      return `${price}, covered by a pass`;
    default:
      return price;
  }
}

/** What using a pass costs the pass, for the checkout panel and the pass page. */
export function passUseText(remainingVisits: number | null): string {
  return remainingVisits === null ? 'covered by your pass' : 'one visit of your pass is used';
}

type BookingState = Pick<Booking, 'status' | 'cancelReason'>;

/** Short status text for lists; a cancelled booking says why. */
export function statusText(booking: BookingState): string {
  return statusWords(booking, 'you');
}

/** The same status as seen by an administrator: not "by you". */
export function adminStatusText(booking: BookingState): string {
  return statusWords(booking, 'the customer');
}

function statusWords(booking: BookingState, who: string): string {
  switch (booking.status) {
    case 'PENDING':
      return 'Pending';
    case 'CONFIRMED':
      return 'Confirmed';
    case 'CANCELLED':
      return booking.cancelReason === 'EXPIRED' ? 'Cancelled: the slot started' : `Cancelled by ${who}`;
  }
}
