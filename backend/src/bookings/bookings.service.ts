import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, QueryFailedError, Repository } from 'typeorm';
import { ScheduleSlot } from '../catalog/schedule-slot.entity.js';
import { Booking } from './booking.entity.js';
import {
  BOOKING_PAGE_SIZE,
  type MyBookingsQueryDto,
} from './dto/booking-queries.dto.js';
import { SlotBookingsService } from './slot-bookings.service.js';
import { isOpenForBooking } from './slot-rules.js';

const SLOT_RELATIONS = {
  hall: { center: true },
  section: true,
  trainer: true,
} as const;
const WITH_SLOT = { slot: SLOT_RELATIONS } as const;
const UNIQUE_VIOLATION = '23505';
/** One scheduler tick expires at most this many bookings; the rest wait for the next tick. */
const EXPIRY_BATCH = 500;

@Injectable()
export class BookingsService {
  private readonly logger = new Logger(BookingsService.name);

  constructor(
    @InjectRepository(Booking) private readonly bookings: Repository<Booking>,
    @InjectRepository(ScheduleSlot)
    private readonly slots: Repository<ScheduleSlot>,
    private readonly slotBookings: SlotBookingsService,
  ) {}

  /**
   * Creates a PENDING booking after checking that the slot can be booked now. The
   * place is not held: checkout repeats the capacity check under row locks (M05).
   */
  async create(userId: string, slotId: string): Promise<Booking> {
    const slot = await this.slots.findOne({
      where: { id: slotId },
      relations: SLOT_RELATIONS,
    });
    if (!slot) throw new NotFoundException('Slot not found');
    const now = new Date();
    if (slot.startsAt <= now)
      throw new ConflictException('The slot has already started');
    if (!isOpenForBooking(slot, now))
      throw new ConflictException('The slot is no longer available');

    if (
      await this.bookings.existsBy({ userId, slotId, status: Not('CANCELLED') })
    )
      throw new ConflictException('You already have a booking for this slot');
    if ((await this.slotBookings.confirmedCount(slotId)) >= slot.capacity)
      throw new ConflictException('There are no free places in this slot');
    if (await this.overlapsConfirmed(userId, slot))
      throw new ConflictException(
        'You have a confirmed booking at the same time',
      );

    try {
      const saved = await this.bookings.save(
        this.bookings.create({ userId, slotId }),
      );
      return await this.getMine(userId, saved.id);
    } catch (error) {
      // Two simultaneous requests passed the check above; the unique index decides.
      if (isUniqueViolation(error))
        throw new ConflictException('You already have a booking for this slot');
      throw error;
    }
  }

  /** The customer's own bookings, newest first, including cancelled ones. */
  list(userId: string, query: MyBookingsQueryDto): Promise<Booking[]> {
    return this.bookings.find({
      where: { userId, ...(query.status && { status: query.status }) },
      relations: WITH_SLOT,
      order: { createdAt: 'DESC', id: 'DESC' },
      skip: query.offset ?? 0,
      take: BOOKING_PAGE_SIZE,
    });
  }

  /** Someone else's booking looks the same as a missing one. */
  async getMine(userId: string, id: string): Promise<Booking> {
    const booking = await this.bookings.findOne({
      where: { id, userId },
      relations: WITH_SLOT,
    });
    if (!booking) throw new NotFoundException('Booking not found');
    return booking;
  }

  async cancel(userId: string, id: string): Promise<Booking> {
    await this.bookings.manager.transaction(async (manager) => {
      const booking = await manager.findOne(Booking, {
        where: { id, userId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!booking) throw new NotFoundException('Booking not found');
      booking.cancel(new Date());
      await manager.save(booking);
    });
    return this.getMine(userId, id);
  }

  /** Cancels (EXPIRED) the PENDING bookings whose slot has started. Returns how many. */
  async expirePending(now: Date): Promise<number> {
    const due = await this.bookings
      .createQueryBuilder('booking')
      .innerJoin('booking.slot', 'slot')
      .select('booking.id', 'id')
      .where("booking.status = 'PENDING' AND slot.startsAt <= :now", { now })
      .orderBy('slot.startsAt', 'ASC')
      .limit(EXPIRY_BATCH)
      .getRawMany<{ id: string }>();
    let expired = 0;
    for (const { id } of due) {
      // One failing booking must not keep the others from expiring.
      try {
        if (await this.expireOne(id, now)) expired += 1;
      } catch (error) {
        this.logger.error(`Could not expire booking ${id}`, error);
      }
    }
    return expired;
  }

  private async expireOne(id: string, now: Date): Promise<boolean> {
    return this.bookings.manager.transaction(async (manager) => {
      const booking = await manager.findOne(Booking, {
        where: { id },
        lock: { mode: 'pessimistic_write' },
      });
      if (!booking) return false;
      try {
        booking.expire(now);
      } catch (error) {
        // The customer cancelled, or checkout confirmed it, since the list was read:
        // the State refuses, and there is nothing left to expire.
        if (error instanceof ConflictException) return false;
        throw error;
      }
      await manager.save(booking);
      return true;
    });
  }

  private async overlapsConfirmed(
    userId: string,
    slot: ScheduleSlot,
  ): Promise<boolean> {
    return this.bookings
      .createQueryBuilder('booking')
      .innerJoin('booking.slot', 'other')
      .where("booking.userId = :userId AND booking.status = 'CONFIRMED'", {
        userId,
      })
      .andWhere('other.startsAt < :endsAt AND other.endsAt > :startsAt', {
        startsAt: slot.startsAt,
        endsAt: slot.endsAt,
      })
      .getExists();
  }
}

function isUniqueViolation(error: unknown): boolean {
  return (
    error instanceof QueryFailedError &&
    (error.driverError as { code?: string } | undefined)?.code ===
      UNIQUE_VIOLATION
  );
}
