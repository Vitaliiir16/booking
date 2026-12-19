import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { containsPattern } from '../common/search.js';
import { LoyaltyEntry } from '../loyalty/loyalty-entry.entity.js';
import { Membership } from '../memberships/membership.entity.js';
import { Payment } from '../payments/payment.entity.js';
import { Booking } from './booking.entity.js';
import {
  ADMIN_BOOKING_PAGE_SIZE,
  type AdminBookingsQueryDto,
} from './dto/admin-booking-queries.dto.js';
import {
  AdminBookingDetailDto,
  AdminBookingDto,
  type AdminBookingsPageDto,
} from './dto/admin-booking.dto.js';

/**
 * Read-only view of every customer's bookings for the administrator. It has no write
 * method on purpose: the status, the payments and the bonus ledger change only through
 * the customer's own cancel and checkout.
 */
@Injectable()
export class AdminBookingsService {
  constructor(
    @InjectRepository(Booking) private readonly bookings: Repository<Booking>,
    @InjectRepository(Payment) private readonly payments: Repository<Payment>,
    @InjectRepository(LoyaltyEntry)
    private readonly entries: Repository<LoyaltyEntry>,
    @InjectRepository(Membership)
    private readonly memberships: Repository<Membership>,
  ) {}

  async list(query: AdminBookingsQueryDto): Promise<AdminBookingsPageDto> {
    if (query.from && query.to && query.from > query.to)
      throw new BadRequestException('from must not be after to');
    const builder = this.bookings
      .createQueryBuilder('booking')
      .innerJoinAndSelect('booking.slot', 'slot')
      .innerJoinAndSelect('slot.hall', 'hall')
      .innerJoinAndSelect('hall.center', 'center')
      .leftJoinAndSelect('slot.section', 'section')
      .leftJoinAndSelect('slot.trainer', 'trainer')
      .innerJoinAndSelect('booking.customer', 'customer');
    if (query.status)
      builder.andWhere('booking.status = :status', { status: query.status });
    if (query.userId)
      builder.andWhere('booking.userId = :userId', { userId: query.userId });
    if (query.search)
      builder.andWhere(
        '(customer.name ILIKE :pattern OR customer.email ILIKE :pattern)',
        { pattern: containsPattern(query.search) },
      );
    // The training day is the Kyiv calendar day of the slot start, like the slot filters.
    if (query.from)
      builder.andWhere(
        "slot.startsAt >= CAST(:from AS date)::timestamp AT TIME ZONE 'Europe/Kyiv'",
        { from: query.from },
      );
    if (query.to)
      builder.andWhere(
        "slot.startsAt < (CAST(:to AS date) + 1)::timestamp AT TIME ZONE 'Europe/Kyiv'",
        { to: query.to },
      );
    const [bookings, total] = await builder
      .orderBy('booking.createdAt', 'DESC')
      .addOrderBy('booking.id', 'DESC')
      .skip(query.offset ?? 0)
      .take(ADMIN_BOOKING_PAGE_SIZE)
      .getManyAndCount();

    const now = new Date();
    return {
      items: bookings.map((booking) => AdminBookingDto.of(booking, now)),
      total,
    };
  }

  async getOne(id: string): Promise<AdminBookingDetailDto> {
    const booking = await this.bookings.findOne({
      where: { id },
      relations: {
        customer: true,
        slot: { hall: { center: true }, section: true, trainer: true },
      },
    });
    if (!booking) throw new NotFoundException('Booking not found');
    const now = new Date();
    const [payments, pass, bonus] = await Promise.all([
      this.payments.find({
        where: { bookingId: id },
        order: { createdAt: 'ASC', id: 'ASC' },
      }),
      booking.membershipId
        ? this.memberships.findOne({
            where: { id: booking.membershipId },
            relations: { plan: true },
          })
        : null,
      this.entries.findOneBy({ bookingId: id }),
    ]);
    return AdminBookingDetailDto.detail(AdminBookingDto.of(booking, now), now, {
      payments,
      pass,
      bonus,
    });
  }
}
