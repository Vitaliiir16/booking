import type { LoyaltyTier } from '../../users/user-enums.js';
import { CorporateStrategy } from './corporate.strategy.js';
import { PremiumStrategy } from './premium.strategy.js';
import type { PricingStrategy } from './pricing-strategy.js';
import { StandardStrategy } from './standard.strategy.js';

// The strategies keep no data, so one shared instance per tier is enough.
const STRATEGIES: Record<LoyaltyTier, PricingStrategy> = {
  STANDARD: new StandardStrategy(),
  PREMIUM: new PremiumStrategy(),
  CORPORATE: new CorporateStrategy(),
};

export const strategyFor = (tier: LoyaltyTier): PricingStrategy =>
  STRATEGIES[tier];

/** In the order the tiers are shown to customers. */
export const allStrategies = (): PricingStrategy[] => [
  STRATEGIES.STANDARD,
  STRATEGIES.PREMIUM,
  STRATEGIES.CORPORATE,
];
