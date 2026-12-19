import type {
  PriceQuote,
  PricedSlot,
  PricingStrategy,
} from './pricing-strategy.js';

export class StandardStrategy implements PricingStrategy {
  readonly tier = 'STANDARD';
  readonly bonusPoints = 10;
  readonly privilege = 'Standard price.';

  quote(slot: PricedSlot): PriceQuote {
    return {
      basePriceMinor: slot.priceMinor,
      priceMinor: slot.priceMinor,
      pointsAwarded: this.bonusPoints,
    };
  }
}
