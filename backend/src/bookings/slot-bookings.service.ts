import { ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { EntityManager, Repository } from 'typeorm';
import type { ScheduleSlot } from '../catalog/schedule-slot.entity.js';
import { Booking } from './booking.entity.js';

/** What a set of upcoming slots is selected by; a centre is reached through its halls. */
export interface SlotScope {
  by: 'slot' | 'section' | 'hall' | 'center' | 'trainer';
  id: string;
}

const SCOPE_SQL: Record<SlotScope['by'], { join: string; column: string }> = {
  slot: { join: '', column: 's.id' },
  section: { join: '', column: 's.section_id' },
  hall: { join: '', column: 's.hall_id' },
  trainer: { join: '', column: 's.trainer_id' },
  center: {
    join: 'JOIN halls h ON h.id = s.hall_id',
    column: 'h.center_id',
  },
};

/**
 * Booking facts the catalogue needs: how many places are taken and whether a change
 * to a slot or to something above it would break a confirmed booking.
 * Only CONFIRMED bookings take a place; PENDING ones do not.
 */
@Injectable()
export class SlotBookingsService {
  constructor(
    @InjectRepository(Booking) private readonly bookings: Repository<Booking>,
  ) {}

  /** Free places per slot id; every given slot has an entry. */
  async freePlaces(slots: ScheduleSlot[]): Promise<Map<string, number>> {
    const free = new Map(slots.map((slot) => [slot.id, slot.capacity]));
    if (slots.length === 0) return free;
    const taken = await this.bookings
      .createQueryBuilder('booking')
      .select('booking.slotId', 'slotId')
      .addSelect('count(*)::int', 'confirmed')
      .where("booking.status = 'CONFIRMED'")
      .andWhere('booking.slotId IN (:...ids)', { ids: [...free.keys()] })
      .groupBy('booking.slotId')
      .getRawMany<{ slotId: string; confirmed: number }>();
    for (const { slotId, confirmed } of taken) {
      free.set(slotId, Math.max(0, (free.get(slotId) ?? 0) - confirmed));
    }
    return free;
  }

  async confirmedCount(slotId: string): Promise<number> {
    return this.bookings.countBy({ slotId, status: 'CONFIRMED' });
  }

  /**
   * Refuses to deactivate a slot, or something above it, while an upcoming slot has a
   * confirmed booking. The slot rows are locked first (in id order, so two admins
   * cannot deadlock) because checkout also locks the slot before it confirms:
   * a booking cannot be confirmed in the gap between this check and the update.
   * Call inside the transaction that performs the update.
   */
  async assertNoUpcomingConfirmed(
    manager: EntityManager,
    scope: SlotScope,
  ): Promise<void> {
    const { join, column } = SCOPE_SQL[scope.by];
    await manager.query(
      `SELECT s.id FROM schedule_slots s ${join}
       WHERE ${column} = $1 AND s.starts_at > now()
       ORDER BY s.id FOR UPDATE OF s`,
      [scope.id],
    );
    const [row] = await manager.query<{ count: number }[]>(
      `SELECT count(*)::int AS count
       FROM bookings b JOIN schedule_slots s ON s.id = b.slot_id ${join}
       WHERE ${column} = $1 AND s.starts_at > now() AND b.status = 'CONFIRMED'`,
      [scope.id],
    );
    if (row && row.count > 0) {
      throw new ConflictException(
        `Cannot deactivate: ${row.count} confirmed booking(s) exist for upcoming slots`,
      );
    }
  }

  /** The capacity of a slot cannot go below the places already confirmed. */
  async assertCapacityHolds(
    manager: EntityManager,
    slotId: string,
    capacity: number,
  ): Promise<void> {
    await manager.query(
      'SELECT id FROM schedule_slots WHERE id = $1 FOR UPDATE',
      [slotId],
    );
    const confirmed = await manager.countBy(Booking, {
      slotId,
      status: 'CONFIRMED',
    });
    if (capacity < confirmed) {
      throw new ConflictException(
        `Capacity cannot be lower than the ${confirmed} confirmed booking(s)`,
      );
    }
  }
}
