import { Injectable } from '@nestjs/common';
import { CURRENCY } from '../payment-enums.js';
import type {
  ChargeRequest,
  PaymentGateway,
  PaymentResult,
} from '../payment-gateway.js';
import {
  DemoPaymentProcessor,
  type ProcessorRequest,
} from './demo-payment-processor.js';

const NUMERIC_CODES: Record<typeof CURRENCY, number> = { UAH: 980 };

/**
 * Adapter pattern: lets the checkout talk to the demo processor through the
 * PaymentGateway port. It converts kopiykas to the processor's decimal string and
 * currency code, and the processor's response codes back to a PaymentResult.
 */
@Injectable()
export class DemoPaymentAdapter implements PaymentGateway {
  constructor(private readonly processor: DemoPaymentProcessor) {}

  charge(request: ChargeRequest): Promise<PaymentResult> {
    const response = this.processor.process(toProcessorRequest(request));
    const status = response.responseCode === '00' ? 'SUCCEEDED' : 'DECLINED';
    return Promise.resolve({ status, providerRef: response.transactionId });
  }
}

function toProcessorRequest(request: ChargeRequest): ProcessorRequest {
  return {
    amount: (request.amountMinor / 100).toFixed(2),
    currencyCode: NUMERIC_CODES[CURRENCY],
    merchantOrderId: request.reference,
    scenario: request.outcome === 'APPROVE' ? 'approve' : 'decline',
  };
}
