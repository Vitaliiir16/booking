import type { LoyaltyEntry } from '../../loyalty/loyalty-entry.entity.js';
import type { Membership } from '../../memberships/membership.entity.js';
import type {
  MembershipType,
  PassState,
} from '../../memberships/membership-enums.js';
import { passState } from '../../memberships/membership-rules.js';
import { PaymentDto } from '../../payments/dto/payment-response.dto.js';
import type { Payment } from '../../payments/payment.entity.js';
import type { LoyaltyTier } from '../../users/user-enums.js';
import type { Booking } from '../booking.entity.js';
import { BookingDto } from './booking-responses.dto.js';

export class AdminBookingCustomerDto {
  id: string;
  name: string;
  email: string;
  /** The card the customer holds now, not the one at confirmation (see `bonus.tier`). */
  loyaltyTier: LoyaltyTier;
}

/** A booking of any customer, for the read-only admin overview. */
export class AdminBookingDto extends BookingDto {
  customer: AdminBookingCustomerDto;

  /** Needs the booking loaded with its customer, slot, hall + centre, section and trainer. */
  static of(booking: Booking, now: Date): AdminBookingDto {
    const customer = booking.customer;
    return Object.assign(BookingDto.from(booking, now), {
      customer: {
        id: customer.id,
        name: customer.name,
        email: customer.email,
        loyaltyTier: customer.loyaltyTier,
      },
    });
  }
}

/** The pass that paid, as it is now: it may have been used further, expired or cancelled since. */
export class AdminBookingPassDto {
  id: string;
  planName: string;
  type: MembershipType;
  /** ACTIVE, USED_UP, EXPIRED or CANCELLED, worked out like on the customer's Passes page. */
  state: PassState;
  expiresAt: Date;
  remainingVisits: number | null;
  cancelledAt: Date | null;
}

/** The ledger entry written at confirmation; the tier is the card held at that moment. */
export class AdminBookingBonusDto {
  points: number;
  tier: LoyaltyTier;
  awardedAt: Date;
}

export class AdminBookingDetailDto extends AdminBookingDto {
  /** Every simulated payment attempt for this booking, oldest first (declined ones too). */
  payments: PaymentDto[];
  /** Set only when the booking was paid with a pass. */
  pass: AdminBookingPassDto | null;
  /** Set only when bonus points were awarded. */
  bonus: AdminBookingBonusDto | null;

  static detail(
    base: AdminBookingDto,
    now: Date,
    extras: {
      payments: Payment[];
      pass: Membership | null;
      bonus: LoyaltyEntry | null;
    },
  ): AdminBookingDetailDto {
    const { payments, pass, bonus } = extras;
    return Object.assign(base, {
      payments: payments.map((payment) => PaymentDto.from(payment)),
      pass: pass && {
        id: pass.id,
        planName: pass.plan.name,
        type: pass.type,
        state: passState(pass, now),
        expiresAt: pass.expiresAt,
        remainingVisits: pass.remainingVisits,
        cancelledAt: pass.cancelledAt,
      },
      bonus: bonus && {
        points: bonus.points,
        tier: bonus.tier,
        awardedAt: bonus.createdAt,
      },
    });
  }
}

export class AdminBookingsPageDto {
  items: AdminBookingDto[];
  total: number;
}
