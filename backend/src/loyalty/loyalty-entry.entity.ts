import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';
import type { LoyaltyTier } from '../users/user-enums.js';

/**
 * One bonus award. A booking has at most one (unique booking_id), the points always equal
 * the booking's points_awarded and the user is the booking's owner (composite foreign key),
 * so the ledger cannot disagree with the confirmed booking. Entries are never edited.
 */
@Entity('loyalty_entries')
export class LoyaltyEntry {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @Column({ name: 'booking_id', type: 'uuid' })
  bookingId: string;

  @Column({ type: 'integer' })
  points: number;

  /** The card tier at the moment of confirmation; a later tier change does not rewrite it. */
  @Column({ type: 'varchar', length: 16 })
  tier: LoyaltyTier;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
