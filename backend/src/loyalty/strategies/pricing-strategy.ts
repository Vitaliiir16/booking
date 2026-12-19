import type { Sport } from '../../common/sport.js';
import type { LoyaltyTier } from '../../users/user-enums.js';

/** The part of a slot that decides its price for a card holder. */
export interface PricedSlot {
  priceMinor: number;
  /** Null for a whole-hall rental. */
  section: { sport: Sport } | null;
}

export interface PriceQuote {
  /** The slot's own price in kopiykas, before any card privilege. */
  basePriceMinor: number;
  /** What the customer owes; 0 makes the booking free. */
  priceMinor: number;
  pointsAwarded: number;
}

/**
 * Strategy pattern: every loyalty card tier prices a booking and rewards it in its own
 * way. Checkout and the quote endpoint only know this interface.
 */
export interface PricingStrategy {
  readonly tier: LoyaltyTier;
  /** Points added for each confirmed booking, however it is paid. */
  readonly bonusPoints: number;
  /** One line for the customer: what the card gives besides the bonus points. */
  readonly privilege: string;
  quote(slot: PricedSlot): PriceQuote;
}
