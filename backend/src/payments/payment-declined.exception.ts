import { HttpException, HttpStatus } from '@nestjs/common';
import { PaymentDto } from './dto/payment-response.dto.js';
import type { Payment } from './payment.entity.js';

/**
 * 402 rather than 409: nothing conflicts with the current state, the customer simply
 * has to pay again. The declined attempt is recorded and returned with the error.
 */
export class PaymentDeclinedException extends HttpException {
  constructor(payment: Payment) {
    super(
      {
        statusCode: HttpStatus.PAYMENT_REQUIRED,
        message: 'The simulated payment was declined',
        error: 'Payment Required',
        payment: PaymentDto.from(payment),
      },
      HttpStatus.PAYMENT_REQUIRED,
    );
  }
}
