import { randomUUID } from 'node:crypto';

/** The request shape of the demo processor, which stands in for a third-party SDK. */
export interface ProcessorRequest {
  /** Decimal string in hryvnias, for example "125.50". */
  amount: string;
  /** ISO 4217 numeric currency code; 980 is UAH. */
  currencyCode: number;
  merchantOrderId: string;
  scenario: 'approve' | 'decline';
}

export interface ProcessorResponse {
  /** "00" approved, "05" declined. */
  responseCode: '00' | '05';
  transactionId: string;
}

/**
 * Adaptee of the Adapter pattern. It has its own units (decimal hryvnias), currency
 * codes and response codes, which the domain does not use. It works in memory only:
 * nothing leaves the process and no card data exists.
 */
export class DemoPaymentProcessor {
  process(request: ProcessorRequest): ProcessorResponse {
    return {
      responseCode: request.scenario === 'approve' ? '00' : '05',
      transactionId: `demo-${randomUUID()}`,
    };
  }
}
