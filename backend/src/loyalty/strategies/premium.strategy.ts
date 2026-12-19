import type {
  PriceQuote,
  PricedSlot,
  PricingStrategy,
} from './pricing-strategy.js';

export class PremiumStrategy implements PricingStrategy {
  readonly tier = 'PREMIUM';
  readonly bonusPoints = 15;
  readonly privilege =
    'Places in swimming sections are free. Renting a whole hall is charged at the standard price.';

  quote(slot: PricedSlot): PriceQuote {
    // Only a seat in a swimming section is free; a hall rental has no section.
    const free = slot.section?.sport === 'SWIMMING';
    return {
      basePriceMinor: slot.priceMinor,
      priceMinor: free ? 0 : slot.priceMinor,
      pointsAwarded: this.bonusPoints,
    };
  }
}
