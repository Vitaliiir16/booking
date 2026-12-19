import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DemoPaymentAdapter } from './adapters/demo-payment.adapter.js';
import { DemoPaymentProcessor } from './adapters/demo-payment-processor.js';
import { Payment } from './payment.entity.js';
import { PAYMENT_GATEWAY } from './payment-gateway.js';
import { PaymentsService } from './payments.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Payment])],
  providers: [
    DemoPaymentProcessor,
    { provide: PAYMENT_GATEWAY, useClass: DemoPaymentAdapter },
    PaymentsService,
  ],
  exports: [PAYMENT_GATEWAY, PaymentsService],
})
export class PaymentsModule {}
