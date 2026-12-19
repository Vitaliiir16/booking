import { IsIn, ValidateIf } from 'class-validator';
import {
  SIMULATED_OUTCOMES,
  type SimulatedOutcome,
} from '../../payments/payment-enums.js';
import { PaymentDto } from '../../payments/dto/payment-response.dto.js';
import { BookingDto } from './booking-responses.dto.js';

export const CHECKOUT_FUNDINGS = ['PASS', 'PAYMENT'] as const;
export type CheckoutFunding = (typeof CHECKOUT_FUNDINGS)[number];

export class CheckoutDto {
  /**
   * How to pay: with the active pass (section places only) or with a simulated payment.
   * Not needed when the price is 0: the booking is then free whatever is sent.
   */
  @ValidateIf((_, value) => value !== undefined)
  @IsIn(CHECKOUT_FUNDINGS)
  funding?: CheckoutFunding;

  /** How the simulated payment ends; required with funding PAYMENT, ignored otherwise. */
  @ValidateIf((dto: CheckoutDto) => dto.funding === 'PAYMENT')
  @IsIn(SIMULATED_OUTCOMES)
  paymentOutcome?: SimulatedOutcome;
}

export class CheckoutResultDto {
  booking: BookingDto;
  /** The successful payment, only when funding is PAYMENT. */
  payment: PaymentDto | null;
}
