import type {
  PriceQuote,
  PricedSlot,
  PricingStrategy,
} from './pricing-strategy.js';

const PERCENT_PAID = 85;

export class CorporateStrategy implements PricingStrategy {
  readonly tier = 'CORPORATE';
  readonly bonusPoints = 20;
  readonly privilege = '15% off every booking.';

  quote(slot: PricedSlot): PriceQuote {
    return {
      basePriceMinor: slot.priceMinor,
      priceMinor: this.discounted(slot.priceMinor),
      pointsAwarded: this.bonusPoints,
    };
  }

  /** 85% of the price, rounded half up to a whole kopiyka (integer arithmetic, no float error). */
  private discounted(priceMinor: number): number {
    return Math.floor((priceMinor * PERCENT_PAID + 50) / 100);
  }
}
