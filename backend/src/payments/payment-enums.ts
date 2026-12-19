export const PAYMENT_STATUSES = ['SUCCEEDED', 'DECLINED'] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

/** The customer picks how the simulated payment ends; there are no card details. */
export const SIMULATED_OUTCOMES = ['APPROVE', 'DECLINE'] as const;
export type SimulatedOutcome = (typeof SIMULATED_OUTCOMES)[number];

export const CURRENCY = 'UAH';
