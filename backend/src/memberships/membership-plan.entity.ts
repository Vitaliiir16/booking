import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';
import type { MembershipType } from './membership-enums.js';

/** What a customer can buy. Type is fixed after creation; a SINGLE plan always allows one visit. */
@Entity('membership_plans')
export class MembershipPlan {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 100 })
  name: string;

  @Column({ type: 'varchar', length: 16 })
  type: MembershipType;

  @Column({ name: 'price_minor', type: 'integer' })
  priceMinor: number;

  @Column({ name: 'valid_days', type: 'integer' })
  validDays: number;

  /** Null means unlimited visits. */
  @Column({ name: 'visit_limit', type: 'integer', nullable: true })
  visitLimit: number | null;

  @Column({ type: 'boolean', default: true })
  active: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
