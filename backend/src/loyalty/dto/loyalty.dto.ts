import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';
import type { LoyaltyTier } from '../../users/user-enums.js';
import type { PricingStrategy } from '../strategies/pricing-strategy.js';
import type { LoyaltyHistoryRow } from '../loyalty.service.js';

export class TierInfoDto {
  tier: LoyaltyTier;
  /** Points for every confirmed booking, however it is paid. */
  bonusPoints: number;
  /** What the card gives besides the points. */
  privilege: string;

  static from(strategy: PricingStrategy): TierInfoDto {
    return {
      tier: strategy.tier,
      bonusPoints: strategy.bonusPoints,
      privilege: strategy.privilege,
    };
  }
}

export class LoyaltySummaryDto {
  /** The customer's current card. */
  tier: LoyaltyTier;
  /** Sum of all awards; points are never spent. */
  balance: number;
  /** All three cards, so the page can describe them. */
  tiers: TierInfoDto[];
}

export class LoyaltyEntryDto {
  id: string;
  bookingId: string;
  points: number;
  /** The card the customer held when the booking was confirmed. */
  tier: LoyaltyTier;
  createdAt: Date;
  slotStartsAt: Date;
  /** Null for a whole-hall rental. */
  sectionName: string | null;
  hallName: string;

  static from(row: LoyaltyHistoryRow): LoyaltyEntryDto {
    return { ...row };
  }
}

export class LoyaltyHistoryQueryDto {
  /** Number of entries to skip; a full page means the next one may exist. */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100_000)
  offset?: number;
}
