import type { Booking } from '../../booking.entity.js';
import type { CancelReason } from '../../booking-enums.js';
import type { BookingState } from './booking-state.js';

export class PendingState implements BookingState {
  confirm(booking: Booking, now: Date): void {
    booking.status = 'CONFIRMED';
    booking.confirmedAt = now;
  }

  cancel(booking: Booking, now: Date): void {
    this.cancelWith(booking, 'USER', now);
  }

  expire(booking: Booking, now: Date): void {
    this.cancelWith(booking, 'EXPIRED', now);
  }

  private cancelWith(booking: Booking, reason: CancelReason, now: Date): void {
    booking.status = 'CANCELLED';
    booking.cancelReason = reason;
    booking.cancelledAt = now;
  }
}
