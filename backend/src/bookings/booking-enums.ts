export const BOOKING_STATUSES = ['PENDING', 'CONFIRMED', 'CANCELLED'] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

/** How a confirmed booking was covered: nothing to pay, a pass visit, or a simulated payment. */
export const FUNDINGS = ['FREE', 'PASS', 'PAYMENT'] as const;
export type Funding = (typeof FUNDINGS)[number];

/** USER: the customer cancelled. EXPIRED: the slot started while the booking was still pending. */
export const CANCEL_REASONS = ['USER', 'EXPIRED'] as const;
export type CancelReason = (typeof CANCEL_REASONS)[number];
