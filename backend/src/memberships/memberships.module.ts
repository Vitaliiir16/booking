import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PaymentsModule } from '../payments/payments.module.js';
import { MembershipPlan } from './membership-plan.entity.js';
import { MembershipPlansService } from './membership-plans.service.js';
import { Membership } from './membership.entity.js';
import {
  AdminMembershipPlansController,
  MembershipPlansController,
  MembershipsController,
} from './memberships.controller.js';
import { MembershipsService } from './memberships.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([Membership, MembershipPlan]),
    PaymentsModule,
  ],
  controllers: [
    MembershipPlansController,
    MembershipsController,
    AdminMembershipPlansController,
  ],
  providers: [MembershipPlansService, MembershipsService],
  exports: [MembershipsService],
})
export class MembershipsModule {}
