import type { Booking } from '../api/bookings';

/** How a confirmed booking was paid; null before confirmation. */
export function fundingText(booking: Pick<Booking, 'funding'>): string | null {
  switch (booking.funding) {
    case 'FREE':
      return 'Free';
    case 'PASS':
      return 'Pass (one visit, no payment)';
    case 'PAYMENT':
      return 'Simulated payment';
    case null:
      return null;
  }
}

/** Short status text for lists; a cancelled booking says why. */
export function statusText(booking: Booking): string {
  switch (booking.status) {
    case 'PENDING':
      return 'Pending';
    case 'CONFIRMED':
      return 'Confirmed';
    case 'CANCELLED':
      return booking.cancelReason === 'EXPIRED' ? 'Cancelled: the slot started' : 'Cancelled by you';
  }
}

/** The same status as seen by an administrator: not "by you". */
export function adminStatusText(booking: Pick<Booking, 'status' | 'cancelReason'>): string {
  switch (booking.status) {
    case 'PENDING':
      return 'Pending';
    case 'CONFIRMED':
      return 'Confirmed';
    case 'CANCELLED':
      return booking.cancelReason === 'EXPIRED' ? 'Cancelled: the slot started' : 'Cancelled by the customer';
  }
}
