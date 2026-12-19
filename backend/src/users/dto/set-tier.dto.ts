import { IsIn } from 'class-validator';
import { LOYALTY_TIERS, type LoyaltyTier } from '../user-enums.js';

export class SetTierDto {
  /** The loyalty card the customer holds from now on; bookings already confirmed keep their terms. */
  @IsIn(LOYALTY_TIERS)
  tier: LoyaltyTier;
}
