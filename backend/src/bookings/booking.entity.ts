import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { ScheduleSlot } from '../catalog/schedule-slot.entity.js';
import { User } from '../users/user.entity.js';
import type { BookingStatus, CancelReason, Funding } from './booking-enums.js';
import { stateOf } from './domain/states/booking-states.js';
import type { ConfirmationTerms } from './domain/states/confirmation-terms.js';

/**
 * A customer's order for one slot. PENDING does not hold a place; only CONFIRMED
 * counts against the slot capacity. Status changes go through the State objects.
 */
@Entity('bookings')
export class Booking {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  /** Loaded only by the administrator's overview; the customer's own code uses `userId`. */
  @ManyToOne(() => User)
  @JoinColumn({ name: 'user_id' })
  customer: User;

  @Column({ name: 'slot_id', type: 'uuid' })
  slotId: string;

  @ManyToOne(() => ScheduleSlot)
  @JoinColumn({ name: 'slot_id' })
  slot: ScheduleSlot;

  /** Copy of the slot's time (kept equal by a composite foreign key); lets the database refuse overlaps. */
  @Column({ name: 'slot_starts_at', type: 'timestamptz' })
  slotStartsAt: Date;

  @Column({ name: 'slot_ends_at', type: 'timestamptz' })
  slotEndsAt: Date;

  @Column({ type: 'varchar', length: 16, default: 'PENDING' })
  status: BookingStatus;

  @Column({
    name: 'cancel_reason',
    type: 'varchar',
    length: 16,
    nullable: true,
  })
  cancelReason: CancelReason | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @Column({ name: 'confirmed_at', type: 'timestamptz', nullable: true })
  confirmedAt: Date | null;

  @Column({ name: 'cancelled_at', type: 'timestamptz', nullable: true })
  cancelledAt: Date | null;

  /** Price fixed at confirmation in kopiykas; null until then. */
  @Column({ name: 'price_minor', type: 'integer', nullable: true })
  priceMinor: number | null;

  @Column({ type: 'varchar', length: 8, nullable: true })
  funding: Funding | null;

  /** The pass that paid, only with funding PASS. */
  @Column({ name: 'membership_id', type: 'uuid', nullable: true })
  membershipId: string | null;

  @Column({ name: 'points_awarded', type: 'integer', nullable: true })
  pointsAwarded: number | null;

  /** Price, funding and points are set only here, together with the status. */
  confirm(now: Date, terms: ConfirmationTerms): void {
    stateOf(this.status).confirm(this, now, terms);
  }

  cancel(now: Date): void {
    stateOf(this.status).cancel(this, now);
  }

  expire(now: Date): void {
    stateOf(this.status).expire(this, now);
  }
}
