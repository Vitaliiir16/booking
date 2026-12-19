import type { PaymentStatus, SimulatedOutcome } from './payment-enums.js';

/** What the domain asks a payment provider to do. Amounts are kopiykas (UAH minor units). */
export interface ChargeRequest {
  amountMinor: number;
  /** Our own id of the attempt, passed to the provider as its order reference. */
  reference: string;
  outcome: SimulatedOutcome;
}

export interface PaymentResult {
  status: PaymentStatus;
  providerRef: string;
}

/**
 * The port the application depends on (DIP). The only implementation is the
 * Adapter around the demo processor: no real payment provider is ever called.
 */
export interface PaymentGateway {
  charge(request: ChargeRequest): Promise<PaymentResult>;
}

export const PAYMENT_GATEWAY = Symbol('PAYMENT_GATEWAY');
