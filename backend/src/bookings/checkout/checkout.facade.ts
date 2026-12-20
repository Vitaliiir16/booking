import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository, type EntityManager } from 'typeorm';
import type { ScheduleSlot } from '../../catalog/schedule-slot.entity.js';
import { DomainEventPublisher } from '../../events/domain-event-publisher.js';
import { LoyaltyService } from '../../loyalty/loyalty.service.js';
import { PricingService } from '../../loyalty/pricing.service.js';
import type { Membership } from '../../memberships/membership.entity.js';
import { MembershipsService } from '../../memberships/memberships.service.js';
import type { Payment } from '../../payments/payment.entity.js';
import {
  PAYMENT_GATEWAY,
  type PaymentGateway,
} from '../../payments/payment-gateway.js';
import { PaymentsService } from '../../payments/payments.service.js';
import { lockUser } from '../../users/lock-user.js';
import { UsersService } from '../../users/users.service.js';
import { Booking } from '../booking.entity.js';
import type { Funding } from '../booking-enums.js';
import { BookingsService } from '../bookings.service.js';
import type { CheckoutDto } from '../dto/checkout.dto.js';
import { QuoteDto } from '../dto/quote.dto.js';
import { hasConfirmedOverlap } from '../overlap.js';
import { SlotBookingsService } from '../slot-bookings.service.js';
import { assertBookable } from '../slot-rules.js';

const EXCLUSION_VIOLATION = '23P01';

export type CheckoutResult =
  | { outcome: 'CONFIRMED'; booking: Booking; payment: Payment | null }
  | { outcome: 'DECLINED'; payment: Payment };

type Confirmation =
  | { outcome: 'CONFIRMED'; payment: Payment | null }
  | { outcome: 'DECLINED'; payment: Payment };

interface Funded {
  funding: Funding;
  /** The pass whose visit pays for the booking, only with funding PASS. */
  pass: Membership | null;
}

/**
 * Facade pattern: one call hides everything a checkout needs: the lock order, the
 * re-check of the slot and its places, the price and bonus points of the customer's card
 * (Strategy), the pass or the payment gateway (Adapter), the booking State transition, the
 * loyalty award and the domain events (Observer). Either all of it is saved, or, when the simulated payment is
 * declined, only the declined attempt is.
 *
 * Lock order (user -> slot -> booking -> membership) is the same everywhere, so
 * parallel checkouts, cancellations, expiry and admin changes cannot deadlock.
 */
@Injectable()
export class CheckoutFacade {
  constructor(
    @InjectRepository(Booking) private readonly bookings: Repository<Booking>,
    private readonly bookingsService: BookingsService,
    private readonly slotBookings: SlotBookingsService,
    private readonly memberships: MembershipsService,
    @Inject(PAYMENT_GATEWAY) private readonly gateway: PaymentGateway,
    private readonly payments: PaymentsService,
    private readonly pricing: PricingService,
    private readonly loyalty: LoyaltyService,
    private readonly users: UsersService,
    private readonly events: DomainEventPublisher,
  ) {}

  /**
   * What checkout would charge and award right now. Advisory: it reads the card without a
   * lock, so checkout calculates again under the user lock and its answer is the one that counts.
   */
  async quote(userId: string, bookingId: string): Promise<QuoteDto> {
    const booking = await this.bookingsService.getMine(userId, bookingId);
    if (booking.status !== 'PENDING')
      throw new ConflictException('Only a pending booking has a quote');
    const user = await this.users.findById(userId);
    if (!user) throw new NotFoundException('User not found');
    return QuoteDto.from(
      user.loyaltyTier,
      this.pricing.quote(user.loyaltyTier, booking.slot),
    );
  }

  /**
   * Confirms the user's own PENDING booking. Repeating the call for a confirmed booking
   * returns the same result without a second charge or pass visit.
   */
  async checkout(
    userId: string,
    bookingId: string,
    request: CheckoutDto,
  ): Promise<CheckoutResult> {
    // The slot id is only known from the booking. A booking never changes its slot, so it
    // can be read without a lock; the booking is read again under its lock below.
    const own = await this.bookings.findOne({
      where: { id: bookingId, userId },
      select: { id: true, slotId: true },
    });
    if (!own) throw new NotFoundException('Booking not found');

    const confirmation = await this.bookings.manager
      .transaction((manager) =>
        this.confirm(manager, userId, bookingId, own.slotId, request),
      )
      .catch((error: unknown) => {
        // Backstop: the database refuses two overlapping CONFIRMED bookings of one user.
        if (isExclusionViolation(error))
          throw new ConflictException(
            'You have a confirmed booking at the same time',
          );
        throw error;
      });
    if (confirmation.outcome === 'DECLINED') return confirmation;
    return {
      ...confirmation,
      booking: await this.bookingsService.getMine(userId, bookingId),
    };
  }

  private async confirm(
    manager: EntityManager,
    userId: string,
    bookingId: string,
    slotId: string,
    request: CheckoutDto,
  ): Promise<Confirmation> {
    // The card is read from the locked user row: an admin changing it waits for this
    // transaction, so the booking is priced and rewarded by exactly one tier.
    const { loyaltyTier } = await lockUser(manager, userId);
    const slot = await this.slotBookings.lockSlotWithParents(manager, slotId);
    const booking = await manager.findOne(Booking, {
      where: { id: bookingId, userId },
      lock: { mode: 'pessimistic_write' },
    });
    if (!booking) throw new NotFoundException('Booking not found');
    if (booking.status === 'CONFIRMED') {
      // A repeated or parallel checkout: confirmed bookings are final, nothing is repeated.
      return {
        outcome: 'CONFIRMED',
        payment: await this.payments.findSucceededForBooking(
          manager,
          bookingId,
        ),
      };
    }

    // Everything below is decided under the user and slot locks.
    const now = new Date();
    assertBookable(slot, now);
    if (
      (await this.slotBookings.confirmedCount(slotId, manager)) >= slot.capacity
    )
      throw new ConflictException('There are no free places in this slot');
    if (await hasConfirmedOverlap(manager, userId, slot.startsAt, slot.endsAt))
      throw new ConflictException(
        'You have a confirmed booking at the same time',
      );

    const { priceMinor, pointsAwarded } = this.pricing.quote(loyaltyTier, slot);
    // The customer confirms the amount they saw. Checked before any pass visit or payment.
    if (
      request.expectedPriceMinor !== undefined &&
      request.expectedPriceMinor !== priceMinor
    )
      throw new ConflictException(
        `The price has changed to ${(priceMinor / 100).toFixed(2)} UAH. Check it and confirm again.`,
      );
    const { funding, pass } = await this.chooseFunding(
      manager,
      userId,
      slot,
      priceMinor,
      request,
    );

    // The State is asked before any visit is used or any payment is attempted, so a
    // cancelled booking is refused without side effects. (The funding choice above runs
    // earlier and only reads, so a cancelled booking sent without `funding` gets that 400.)
    // The booking is saved only after the effects succeeded.
    booking.confirm(now, {
      priceMinor,
      funding,
      membershipId: pass?.id ?? null,
      pointsAwarded,
    });

    let payment: Payment | null = null;
    if (pass) await this.memberships.consumeVisit(manager, pass);
    if (funding === 'PAYMENT') {
      if (!request.paymentOutcome)
        throw new BadRequestException('paymentOutcome is required');
      const result = await this.gateway.charge({
        amountMinor: priceMinor,
        reference: randomUUID(),
        outcome: request.paymentOutcome,
      });
      payment = await this.payments.record(manager, {
        userId,
        bookingId,
        amountMinor: priceMinor,
        result,
      });
      // Declined: keep the attempt, leave the booking PENDING (the changed object is dropped).
      if (result.status === 'DECLINED') return { outcome: 'DECLINED', payment };
    }
    await manager.save(booking);
    // Same transaction as the confirmation: the booking is never confirmed without its
    // points, and the unique ledger row makes a second award impossible.
    await this.loyalty.award(manager, {
      userId,
      bookingId,
      points: pointsAwarded,
      tier: loyaltyTier,
    });
    // Observers (in-app notifications) run in the same transaction, so they are saved or
    // rolled back with the confirmation. Only this first confirmation gets here: a repeated
    // checkout returned above, and the notification keys are unique per booking anyway.
    await this.events.publish(
      {
        type: 'BookingConfirmed',
        userId,
        bookingId,
        title: slot.section?.name ?? `Hall rental: ${slot.hall.name}`,
        slotStartsAt: slot.startsAt,
      },
      manager,
    );
    await this.events.publish(
      {
        type: 'BonusAwarded',
        userId,
        bookingId,
        points: pointsAwarded,
        tier: loyaltyTier,
      },
      manager,
    );
    return { outcome: 'CONFIRMED', payment };
  }

  private async chooseFunding(
    manager: EntityManager,
    userId: string,
    slot: ScheduleSlot,
    priceMinor: number,
    request: CheckoutDto,
  ): Promise<Funded> {
    if (priceMinor === 0) return { funding: 'FREE', pass: null };
    if (request.funding === undefined)
      throw new BadRequestException('Choose how to pay: PASS or PAYMENT');
    if (request.funding === 'PAYMENT')
      return { funding: 'PAYMENT', pass: null };
    if (!slot.sectionId)
      throw new ConflictException(
        'A pass pays for places in a section, not for renting a hall',
      );
    const pass = await this.memberships.lockPassForVisit(
      manager,
      userId,
      slot.startsAt,
    );
    return { funding: 'PASS', pass };
  }
}

function isExclusionViolation(error: unknown): boolean {
  return (
    error instanceof QueryFailedError &&
    (error.driverError as { code?: string } | undefined)?.code ===
      EXCLUSION_VIOLATION
  );
}
