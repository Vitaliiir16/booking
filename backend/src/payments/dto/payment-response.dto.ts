import type { Payment } from '../payment.entity.js';
import type { PaymentStatus } from '../payment-enums.js';

export class PaymentDto {
  id: string;
  amountMinor: number;
  currency: string;
  status: PaymentStatus;
  /** Reference of the simulated processor. */
  providerRef: string;
  createdAt: Date;

  static from(payment: Payment): PaymentDto {
    return {
      id: payment.id,
      amountMinor: payment.amountMinor,
      currency: payment.currency,
      status: payment.status,
      providerRef: payment.providerRef,
      createdAt: payment.createdAt,
    };
  }
}
