import { ConflictException } from '@nestjs/common';
import type { BookingState } from './booking-state.js';

export class ConfirmedState implements BookingState {
  confirm(): void {
    throw new ConflictException('The booking is already confirmed');
  }

  cancel(): void {
    throw new ConflictException('A confirmed booking cannot be cancelled');
  }

  expire(): void {
    throw new ConflictException('Only a pending booking can expire');
  }
}
