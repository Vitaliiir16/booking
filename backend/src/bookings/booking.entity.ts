import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { ScheduleSlot } from '../catalog/schedule-slot.entity.js';
import type { BookingStatus, CancelReason } from './booking-enums.js';
import { stateOf } from './domain/states/booking-states.js';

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

  @Column({ name: 'slot_id', type: 'uuid' })
  slotId: string;

  @ManyToOne(() => ScheduleSlot)
  @JoinColumn({ name: 'slot_id' })
  slot: ScheduleSlot;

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

  confirm(now: Date): void {
    stateOf(this.status).confirm(this, now);
  }

  cancel(now: Date): void {
    stateOf(this.status).cancel(this, now);
  }

  expire(now: Date): void {
    stateOf(this.status).expire(this, now);
  }
}
