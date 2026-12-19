import type { Booking } from '../api/bookings';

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
