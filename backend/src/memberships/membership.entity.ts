import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { MembershipPlan } from './membership-plan.entity.js';
import type { MembershipStatus, MembershipType } from './membership-enums.js';

/** A bought pass. It keeps the terms of the plan at the time of purchase. */
@Entity('memberships')
export class Membership {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @Column({ name: 'plan_id', type: 'uuid' })
  planId: string;

  @ManyToOne(() => MembershipPlan)
  @JoinColumn({ name: 'plan_id' })
  plan: MembershipPlan;

  @Column({ type: 'varchar', length: 16 })
  type: MembershipType;

  @Column({
    name: 'company_name',
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  companyName: string | null;

  @Column({ name: 'starts_at', type: 'timestamptz' })
  startsAt: Date;

  @Column({ name: 'expires_at', type: 'timestamptz' })
  expiresAt: Date;

  /** Null means unlimited. */
  @Column({ name: 'remaining_visits', type: 'integer', nullable: true })
  remainingVisits: number | null;

  @Column({ type: 'varchar', length: 16, default: 'ACTIVE' })
  status: MembershipStatus;

  @Column({ name: 'price_paid_minor', type: 'integer' })
  pricePaidMinor: number;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @Column({ name: 'cancelled_at', type: 'timestamptz', nullable: true })
  cancelledAt: Date | null;
}
