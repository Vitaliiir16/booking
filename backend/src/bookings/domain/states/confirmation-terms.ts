import type { Funding } from '../../booking-enums.js';

/** What is fixed on a booking at the moment it is confirmed; it never changes afterwards. */
export interface ConfirmationTerms {
  priceMinor: number;
  funding: Funding;
  /** The pass that paid for the visit, only with funding PASS. */
  membershipId: string | null;
  pointsAwarded: number;
}
