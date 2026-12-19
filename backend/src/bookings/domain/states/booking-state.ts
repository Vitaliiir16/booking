import type { Booking } from '../../booking.entity.js';

/**
 * State pattern: what a booking may do depends on its status. Each status has one
 * class that either performs the transition on the booking or rejects it with 409.
 */
export interface BookingState {
  /** Funding succeeded (checkout, M05). */
  confirm(booking: Booking, now: Date): void;
  /** The customer cancels. */
  cancel(booking: Booking, now: Date): void;
  /** The slot has started and nothing confirmed the booking (scheduler). */
  expire(booking: Booking, now: Date): void;
}
