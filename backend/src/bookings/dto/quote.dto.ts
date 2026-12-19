import type { PriceQuote } from '../../loyalty/strategies/pricing-strategy.js';
import type { LoyaltyTier } from '../../users/user-enums.js';

/** The price and bonus points checkout would give this customer for a pending booking. */
export class QuoteDto {
  /** The customer's current loyalty card. */
  tier: LoyaltyTier;
  /** The slot's own price in kopiykas. */
  basePriceMinor: number;
  /** What the customer pays; 0 means the booking is free. */
  priceMinor: number;
  /** What the card takes off the base price. */
  discountMinor: number;
  /** Points added when the booking is confirmed. */
  pointsAwarded: number;

  static from(tier: LoyaltyTier, quote: PriceQuote): QuoteDto {
    return {
      tier,
      basePriceMinor: quote.basePriceMinor,
      priceMinor: quote.priceMinor,
      discountMinor: quote.basePriceMinor - quote.priceMinor,
      pointsAwarded: quote.pointsAwarded,
    };
  }
}
