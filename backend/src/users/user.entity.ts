import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';
import type { Sport } from '../common/sport.js';
import type { LoyaltyTier, UserRole } from './user-enums.js';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 254 })
  email: string;

  @Column({ name: 'password_hash', type: 'text', select: false })
  passwordHash: string;

  @Column({ type: 'varchar', length: 16, default: 'CUSTOMER' })
  role: UserRole;

  @Column({ type: 'varchar', length: 100 })
  name: string;

  @Column({ type: 'varchar', length: 20, nullable: true })
  phone: string | null;

  @Column({ type: 'bytea', nullable: true, select: false })
  avatar: Buffer | null;

  @Column({ name: 'avatar_mime', type: 'varchar', length: 32, nullable: true })
  avatarMime: string | null;

  @Column({
    name: 'preferred_sports',
    type: 'text',
    array: true,
    default: '{}',
  })
  preferredSports: Sport[];

  @Column({
    name: 'loyalty_tier',
    type: 'varchar',
    length: 16,
    default: 'STANDARD',
  })
  loyaltyTier: LoyaltyTier;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
