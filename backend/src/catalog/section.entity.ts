import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import type { Sport } from '../common/sport.js';
import type { AgeCategory, SectionLevel } from './catalog-enums.js';
import { Hall } from './hall.entity.js';
import { Trainer } from './trainer.entity.js';

@Entity('sections')
export class Section {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'hall_id', type: 'uuid' })
  hallId: string;

  @ManyToOne(() => Hall)
  @JoinColumn({ name: 'hall_id' })
  hall: Hall;

  @Column({ name: 'trainer_id', type: 'uuid' })
  trainerId: string;

  @ManyToOne(() => Trainer)
  @JoinColumn({ name: 'trainer_id' })
  trainer: Trainer;

  @Column({ type: 'varchar', length: 100 })
  name: string;

  @Column({ type: 'text', default: '' })
  description: string;

  @Column({ type: 'varchar', length: 16 })
  sport: Sport;

  @Column({ type: 'varchar', length: 16 })
  level: SectionLevel;

  @Column({ name: 'age_category', type: 'varchar', length: 16 })
  ageCategory: AgeCategory;

  @Column({ type: 'boolean', default: true })
  active: boolean;

  /** When an administrator announced the section to customers; null = not announced. */
  @Column({ name: 'published_at', type: 'timestamptz', nullable: true })
  publishedAt: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
