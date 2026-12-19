import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsersModule } from '../users/users.module.js';
import { LoyaltyEntry } from './loyalty-entry.entity.js';
import { LoyaltyController } from './loyalty.controller.js';
import { LoyaltyService } from './loyalty.service.js';
import { PricingService } from './pricing.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([LoyaltyEntry]), UsersModule],
  controllers: [LoyaltyController],
  providers: [LoyaltyService, PricingService],
  exports: [LoyaltyService, PricingService],
})
export class LoyaltyModule {}
