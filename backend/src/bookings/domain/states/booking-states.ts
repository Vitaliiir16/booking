import type { BookingStatus } from '../../booking-enums.js';
import type { BookingState } from './booking-state.js';
import { CancelledState } from './cancelled.state.js';
import { ConfirmedState } from './confirmed.state.js';
import { PendingState } from './pending.state.js';

const STATES: Record<BookingStatus, BookingState> = {
  PENDING: new PendingState(),
  CONFIRMED: new ConfirmedState(),
  CANCELLED: new CancelledState(),
};

/** The state objects carry no data, so one shared instance per status is enough. */
export const stateOf = (status: BookingStatus): BookingState => STATES[status];
