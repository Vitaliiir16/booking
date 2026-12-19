import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { BookingsService } from './bookings.service.js';

/** Runs every minute on the single backend instance. */
@Injectable()
export class BookingExpiryJob {
  private readonly logger = new Logger(BookingExpiryJob.name);
  private running = false;

  constructor(private readonly bookings: BookingsService) {}

  @Cron(CronExpression.EVERY_MINUTE)
  async run(): Promise<void> {
    if (this.running) return;
    this.running = true;
    try {
      const expired = await this.bookings.expirePending(new Date());
      if (expired > 0)
        this.logger.log(
          `Expired ${expired} pending booking(s) of started slots`,
        );
    } catch (error) {
      this.logger.error('Expiring pending bookings failed', error);
    } finally {
      this.running = false;
    }
  }
}
