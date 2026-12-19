import { Injectable } from '@nestjs/common';
import type { LoyaltyTier } from '../users/user-enums.js';
import { strategyFor } from './strategies/pricing-strategies.js';
import type { PriceQuote, PricedSlot } from './strategies/pricing-strategy.js';

/** Chooses the Strategy of the customer's card tier; the only place that does. */
@Injectable()
export class PricingService {
  quote(tier: LoyaltyTier, slot: PricedSlot): PriceQuote {
    return strategyFor(tier).quote(slot);
  }
}
