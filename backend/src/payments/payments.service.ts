import { Injectable } from '@nestjs/common';
import type { EntityManager } from 'typeorm';
import { Payment } from './payment.entity.js';
import type { PaymentResult } from './payment-gateway.js';

/** What a payment pays for: a booking, or a pass plan (the membership id follows on success). */
export interface PaymentAttempt {
  userId: string;
  amountMinor: number;
  result: PaymentResult;
  bookingId?: string;
  planId?: string;
  membershipId?: string;
}

@Injectable()
export class PaymentsService {
  /** Stores the attempt in the caller's transaction, so it commits or rolls back with it. */
  async record(
    manager: EntityManager,
    attempt: PaymentAttempt,
  ): Promise<Payment> {
    return manager.save(
      manager.create(Payment, {
        userId: attempt.userId,
        bookingId: attempt.bookingId ?? null,
        planId: attempt.planId ?? null,
        membershipId: attempt.membershipId ?? null,
        amountMinor: attempt.amountMinor,
        status: attempt.result.status,
        providerRef: attempt.result.providerRef,
      }),
    );
  }

  findSucceededForBooking(
    manager: EntityManager,
    bookingId: string,
  ): Promise<Payment | null> {
    return manager.findOneBy(Payment, { bookingId, status: 'SUCCEEDED' });
  }
}
