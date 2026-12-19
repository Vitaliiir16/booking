import { Transform } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Max,
  Min,
  IsBoolean,
} from 'class-validator';
import { trim, WhenPresent } from '../../common/dto-helpers.js';
import { PaymentDto } from '../../payments/dto/payment-response.dto.js';
import {
  SIMULATED_OUTCOMES,
  type SimulatedOutcome,
} from '../../payments/payment-enums.js';
import {
  MEMBERSHIP_TYPES,
  type MembershipType,
  type PassState,
} from '../membership-enums.js';
import type { MembershipPlan } from '../membership-plan.entity.js';
import type { Membership } from '../membership.entity.js';
import { passState } from '../membership-rules.js';

const MAX_PRICE_MINOR = 100_000_000;

export class CreatePlanDto {
  @IsString()
  @Transform(trim)
  @Length(1, 100)
  name: string;

  /** Fixed after creation. SINGLE allows exactly one visit, the others are unlimited. */
  @IsIn(MEMBERSHIP_TYPES)
  type: MembershipType;

  /** Price in kopiykas; a pass is never free. */
  @IsInt()
  @Min(1)
  @Max(MAX_PRICE_MINOR)
  priceMinor: number;

  @IsInt()
  @Min(1)
  @Max(366)
  validDays: number;
}

/** Only affects passes bought afterwards: a bought pass keeps its own terms. */
export class UpdatePlanDto {
  @WhenPresent()
  @IsString()
  @Transform(trim)
  @Length(1, 100)
  name?: string;

  @WhenPresent()
  @IsInt()
  @Min(1)
  @Max(MAX_PRICE_MINOR)
  priceMinor?: number;

  @WhenPresent()
  @IsInt()
  @Min(1)
  @Max(366)
  validDays?: number;

  @WhenPresent()
  @IsBoolean()
  active?: boolean;
}

export class PurchaseMembershipDto {
  @IsUUID()
  planId: string;

  /** Required for a CORPORATE plan, not allowed for the others. */
  @IsOptional()
  @IsString()
  @Transform(trim)
  @Length(1, 100)
  companyName?: string;

  /** How the simulated payment ends. */
  @IsIn(SIMULATED_OUTCOMES)
  paymentOutcome: SimulatedOutcome;
}

export class MembershipPlanDto {
  id: string;
  name: string;
  type: MembershipType;
  priceMinor: number;
  validDays: number;
  /** Null means unlimited. */
  visitLimit: number | null;
  active: boolean;

  static from(plan: MembershipPlan): MembershipPlanDto {
    return {
      id: plan.id,
      name: plan.name,
      type: plan.type,
      priceMinor: plan.priceMinor,
      validDays: plan.validDays,
      visitLimit: plan.visitLimit,
      active: plan.active,
    };
  }
}

export class MembershipDto {
  id: string;
  planName: string;
  type: MembershipType;
  companyName: string | null;
  startsAt: Date;
  expiresAt: Date;
  /** Null means unlimited. */
  remainingVisits: number | null;
  /** ACTIVE, USED_UP, EXPIRED or CANCELLED. */
  state: PassState;
  pricePaidMinor: number;
  createdAt: Date;
  cancelledAt: Date | null;

  /** Needs the membership loaded with its plan. */
  static from(pass: Membership, now: Date): MembershipDto {
    return {
      id: pass.id,
      planName: pass.plan.name,
      type: pass.type,
      companyName: pass.companyName,
      startsAt: pass.startsAt,
      expiresAt: pass.expiresAt,
      remainingVisits: pass.remainingVisits,
      state: passState(pass, now),
      pricePaidMinor: pass.pricePaidMinor,
      createdAt: pass.createdAt,
      cancelledAt: pass.cancelledAt,
    };
  }
}

export class PurchaseResultDto {
  membership: MembershipDto;
  payment: PaymentDto;
}
