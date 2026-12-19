import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { DataSource } from 'typeorm';
import { DomainEventPublisher } from '../events/domain-event-publisher.js';

/** A booking is reminded about once its slot starts within this many hours. */
const REMINDER_HOURS = 24;
const BATCH_SIZE = 500;

interface DueBooking {
  id: string;
  userId: string;
  slotStartsAt: Date;
  title: string;
}

/**
 * Every minute on the single backend instance: publishes ReminderDue for each CONFIRMED
 * booking that starts within the next 24 hours and has no reminder yet. Running it twice,
 * or after a restart, finds nothing new: the reminder is stored with the key
 * `reminder:<bookingId>` and the database allows one such row per user.
 */
@Injectable()
export class ReminderJob {
  private readonly logger = new Logger(ReminderJob.name);
  private running = false;

  constructor(
    private readonly dataSource: DataSource,
    private readonly publisher: DomainEventPublisher,
  ) {}

  @Cron(CronExpression.EVERY_MINUTE)
  async run(): Promise<void> {
    if (this.running) return;
    this.running = true;
    try {
      const reminded = await this.sendDue(new Date());
      if (reminded > 0)
        this.logger.log(`Reminded about ${reminded} booking(s)`);
    } catch (error) {
      this.logger.error('Sending reminders failed', error);
    } finally {
      this.running = false;
    }
  }

  /** Returns how many bookings were handled (a booking reminded meanwhile counts as handled). */
  async sendDue(now: Date): Promise<number> {
    const due = await this.dataSource.query<DueBooking[]>(
      `SELECT b.id, b.user_id AS "userId", b.slot_starts_at AS "slotStartsAt",
              COALESCE(sec.name, 'Hall rental: ' || hall.name) AS title
       FROM bookings b
       JOIN schedule_slots s ON s.id = b.slot_id
       JOIN halls hall ON hall.id = s.hall_id
       LEFT JOIN sections sec ON sec.id = s.section_id
       WHERE b.status = 'CONFIRMED'
         AND b.slot_starts_at > $1
         AND b.slot_starts_at <= $1::timestamptz + make_interval(hours => $2)
         AND NOT EXISTS (
           SELECT 1 FROM notifications n
           WHERE n.user_id = b.user_id AND n.event_key = 'reminder:' || b.id::text)
       ORDER BY b.slot_starts_at
       LIMIT $3`,
      [now, REMINDER_HOURS, BATCH_SIZE],
    );
    let handled = 0;
    for (const booking of due) {
      try {
        if (await this.remind(booking, now)) handled += 1;
      } catch (error) {
        // One bad booking must not block the others; it is tried again next minute.
        this.logger.error(`Reminder for booking ${booking.id} failed`, error);
      }
    }
    return handled;
  }

  private remind(booking: DueBooking, now: Date): Promise<boolean> {
    return this.dataSource.transaction(async (manager) => {
      // The booking must still be confirmed and upcoming; the share lock stops a cancel or
      // an expiry slipping in between this check and the notification.
      const rows = await manager.query<unknown[]>(
        `SELECT 1 FROM bookings
         WHERE id = $1 AND status = 'CONFIRMED' AND slot_starts_at > $2 FOR SHARE`,
        [booking.id, now],
      );
      if (rows.length === 0) return false;
      await this.publisher.publish(
        {
          type: 'ReminderDue',
          userId: booking.userId,
          bookingId: booking.id,
          title: booking.title,
          slotStartsAt: booking.slotStartsAt,
        },
        manager,
      );
      return true;
    });
  }
}
