import type { Booking } from '../api/bookings';
import { adminStatusText, statusText } from '../lib/booking';
import { Status } from './Status';

type BookingState = Pick<Booking, 'status' | 'cancelReason'>;

const TONE = { PENDING: 'warn', CONFIRMED: 'ok', CANCELLED: 'off' } as const;

/** The booking status as a word with a dot; `admin` words the cancellation from the staff's side. */
export function BookingStatus({ booking, admin = false }: { booking: BookingState; admin?: boolean }) {
  return <Status tone={TONE[booking.status]}>{admin ? adminStatusText(booking) : statusText(booking)}</Status>;
}
