import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { EntityManager, Repository } from 'typeorm';
import { LoyaltyEntry } from './loyalty-entry.entity.js';
import type { LoyaltyTier } from '../users/user-enums.js';

export const LOYALTY_PAGE_SIZE = 200;

export interface LoyaltyHistoryRow {
  id: string;
  bookingId: string;
  points: number;
  tier: LoyaltyTier;
  createdAt: Date;
  slotStartsAt: Date;
  sectionName: string | null;
  hallName: string;
}

@Injectable()
export class LoyaltyService {
  constructor(
    @InjectRepository(LoyaltyEntry)
    private readonly entries: Repository<LoyaltyEntry>,
  ) {}

  /**
   * Writes the award in the caller's transaction, right after the booking was saved as
   * CONFIRMED, so both commit or neither does. The database refuses a second entry for
   * the same booking and an entry whose points differ from the booking's.
   */
  award(
    manager: EntityManager,
    award: {
      userId: string;
      bookingId: string;
      points: number;
      tier: LoyaltyTier;
    },
  ): Promise<LoyaltyEntry> {
    return manager.save(manager.create(LoyaltyEntry, award));
  }

  /** Points are earned and never spent, so the balance is the sum of the entries. */
  async balance(userId: string): Promise<number> {
    const [row] = await this.entries.query<{ balance: number }[]>(
      'SELECT COALESCE(SUM(points), 0)::int AS balance FROM loyalty_entries WHERE user_id = $1',
      [userId],
    );
    return row?.balance ?? 0;
  }

  /** The user's own awards, newest first. */
  history(userId: string, offset: number): Promise<LoyaltyHistoryRow[]> {
    return this.entries
      .createQueryBuilder('entry')
      .innerJoin('bookings', 'booking', 'booking.id = entry.booking_id')
      .innerJoin('schedule_slots', 'slot', 'slot.id = booking.slot_id')
      .innerJoin('halls', 'hall', 'hall.id = slot.hall_id')
      .leftJoin('sections', 'section', 'section.id = slot.section_id')
      .select([
        'entry.id AS "id"',
        'entry.booking_id AS "bookingId"',
        'entry.points AS "points"',
        'entry.tier AS "tier"',
        'entry.created_at AS "createdAt"',
        'booking.slot_starts_at AS "slotStartsAt"',
        'section.name AS "sectionName"',
        'hall.name AS "hallName"',
      ])
      .where('entry.user_id = :userId', { userId })
      .orderBy('entry.created_at', 'DESC')
      .addOrderBy('entry.id', 'DESC')
      .offset(offset)
      .limit(LOYALTY_PAGE_SIZE)
      .getRawMany<LoyaltyHistoryRow>();
  }
}
