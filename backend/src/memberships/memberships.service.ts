import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  IsNull,
  MoreThan,
  QueryFailedError,
  Repository,
  type EntityManager,
} from 'typeorm';
import type { Payment } from '../payments/payment.entity.js';
import {
  PAYMENT_GATEWAY,
  type PaymentGateway,
} from '../payments/payment-gateway.js';
import { PaymentsService } from '../payments/payments.service.js';
import { lockUser } from '../users/lock-user.js';
import type { PurchaseMembershipDto } from './dto/membership.dto.js';
import { MembershipPlan } from './membership-plan.entity.js';
import { Membership } from './membership.entity.js';
import { passState } from './membership-rules.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const EXCLUSION_VIOLATION = '23P01';
const ALREADY_HAS_PASS = 'You already have an active pass';

export type PurchaseResult =
  | { outcome: 'PURCHASED'; membership: Membership; payment: Payment }
  | { outcome: 'DECLINED'; payment: Payment };

@Injectable()
export class MembershipsService {
  constructor(
    @InjectRepository(Membership)
    private readonly memberships: Repository<Membership>,
    @Inject(PAYMENT_GATEWAY) private readonly gateway: PaymentGateway,
    private readonly payments: PaymentsService,
  ) {}

  /** The customer's passes, newest first, including expired and cancelled ones. */
  listMine(userId: string): Promise<Membership[]> {
    return this.memberships.find({
      where: { userId },
      relations: { plan: true },
      order: { createdAt: 'DESC', id: 'DESC' },
      take: 200,
    });
  }

  /**
   * Buys a pass with a simulated payment. The user row is locked first, so two parallel
   * purchases cannot both pass the "no active pass" check; the exclusion constraint on
   * memberships is the backstop. A declined payment is recorded and creates no pass.
   */
  async purchase(
    userId: string,
    dto: PurchaseMembershipDto,
  ): Promise<PurchaseResult> {
    const result = await this.memberships.manager
      .transaction(async (manager): Promise<PurchaseResult> => {
        await lockUser(manager, userId);
        const now = new Date();
        if (await this.hasUsablePass(manager, userId, now))
          throw new ConflictException(ALREADY_HAS_PASS);

        // Shared lock: an admin cannot change the price between reading it and charging it.
        const plan = await manager.findOne(MembershipPlan, {
          where: { id: dto.planId },
          lock: { mode: 'pessimistic_read' },
        });
        if (!plan) throw new NotFoundException('Plan not found');
        if (!plan.active)
          throw new ConflictException('This plan is no longer available');
        const companyName = this.companyNameFor(plan, dto.companyName);

        const charge = await this.gateway.charge({
          amountMinor: plan.priceMinor,
          reference: randomUUID(),
          outcome: dto.paymentOutcome,
        });
        const attempt = {
          userId,
          planId: plan.id,
          amountMinor: plan.priceMinor,
          result: charge,
        };
        if (charge.status === 'DECLINED')
          return {
            outcome: 'DECLINED',
            payment: await this.payments.record(manager, attempt),
          };

        const membership = await manager.save(
          manager.create(Membership, {
            userId,
            planId: plan.id,
            type: plan.type,
            companyName,
            startsAt: now,
            expiresAt: new Date(now.getTime() + plan.validDays * DAY_MS),
            remainingVisits: plan.visitLimit,
            pricePaidMinor: plan.priceMinor,
          }),
        );
        const payment = await this.payments.record(manager, {
          ...attempt,
          membershipId: membership.id,
        });
        return { outcome: 'PURCHASED', membership, payment };
      })
      .catch((error: unknown) => {
        if (isExclusionViolation(error))
          throw new ConflictException(ALREADY_HAS_PASS);
        throw error;
      });
    if (result.outcome === 'DECLINED') return result;
    return {
      ...result,
      membership: await this.getMine(userId, result.membership.id),
    };
  }

  /** Ends the customer's own pass. Nothing is refunded; bookings already confirmed stay. */
  async cancel(userId: string, id: string): Promise<Membership> {
    await this.memberships.manager.transaction(async (manager) => {
      await lockUser(manager, userId);
      const pass = await manager.findOne(Membership, {
        where: { id, userId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!pass) throw new NotFoundException('Pass not found');
      const now = new Date();
      if (passState(pass, now) !== 'ACTIVE')
        throw new ConflictException('Only an active pass can be cancelled');
      pass.status = 'CANCELLED';
      pass.cancelledAt = now;
      await manager.save(pass);
    });
    return this.getMine(userId, id);
  }

  /**
   * Finds and locks the pass that can pay for a visit starting at `visitStart`: active,
   * not used up, and still valid on that day. Call inside the checkout transaction after
   * the user row is locked; at most one such pass exists per user.
   */
  async lockPassForVisit(
    manager: EntityManager,
    userId: string,
    visitStart: Date,
  ): Promise<Membership> {
    const valid = {
      userId,
      status: 'ACTIVE' as const,
      expiresAt: MoreThan(visitStart),
    };
    const pass = await manager.findOne(Membership, {
      where: [
        { ...valid, remainingVisits: IsNull() },
        { ...valid, remainingVisits: MoreThan(0) },
      ],
      lock: { mode: 'pessimistic_write' },
    });
    if (!pass)
      throw new ConflictException(
        'You have no active pass that covers this slot',
      );
    return pass;
  }

  /** Takes one visit from a limited pass. The guard in the UPDATE makes a double spend impossible. */
  async consumeVisit(manager: EntityManager, pass: Membership): Promise<void> {
    if (pass.remainingVisits === null) return;
    const result = await manager.update(
      Membership,
      { id: pass.id, remainingVisits: MoreThan(0) },
      { remainingVisits: () => 'remaining_visits - 1' },
    );
    if (result.affected !== 1)
      throw new ConflictException('The pass has no visits left');
  }

  private async getMine(userId: string, id: string): Promise<Membership> {
    const pass = await this.memberships.findOne({
      where: { id, userId },
      relations: { plan: true },
    });
    if (!pass) throw new NotFoundException('Pass not found');
    return pass;
  }

  private hasUsablePass(
    manager: EntityManager,
    userId: string,
    now: Date,
  ): Promise<boolean> {
    const valid = {
      userId,
      status: 'ACTIVE' as const,
      expiresAt: MoreThan(now),
    };
    return manager.exists(Membership, {
      where: [
        { ...valid, remainingVisits: IsNull() },
        { ...valid, remainingVisits: MoreThan(0) },
      ],
    });
  }

  private companyNameFor(
    plan: MembershipPlan,
    companyName: string | undefined,
  ): string | null {
    if (plan.type === 'CORPORATE') {
      if (!companyName)
        throw new BadRequestException('A corporate pass needs a company name');
      return companyName;
    }
    if (companyName)
      throw new BadRequestException(
        'A company name is only for corporate passes',
      );
    return null;
  }
}

function isExclusionViolation(error: unknown): boolean {
  return (
    error instanceof QueryFailedError &&
    (error.driverError as { code?: string } | undefined)?.code ===
      EXCLUSION_VIOLATION
  );
}
