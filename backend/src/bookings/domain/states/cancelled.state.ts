import { ConflictException } from '@nestjs/common';
import type { BookingState } from './booking-state.js';

export class CancelledState implements BookingState {
  confirm(): void {
    throw new ConflictException('The booking is cancelled');
  }

  cancel(): void {
    throw new ConflictException('The booking is already cancelled');
  }

  expire(): void {
    throw new ConflictException('Only a pending booking can expire');
  }
}
