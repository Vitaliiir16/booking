import {
  Module,
  type OnModuleDestroy,
  type OnModuleInit,
} from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DomainEventPublisher } from '../events/domain-event-publisher.js';
import { EventsModule } from '../events/events.module.js';
import { Notification } from './notification.entity.js';
import { NotificationsController } from './notifications.controller.js';
import { NotificationsService } from './notifications.service.js';
import { ReminderJob } from './reminder.job.js';
import { BonusAwardedSubscriber } from './subscribers/bonus-awarded.subscriber.js';
import { BookingConfirmedSubscriber } from './subscribers/booking-confirmed.subscriber.js';
import { PromotionPublishedSubscriber } from './subscribers/promotion-published.subscriber.js';
import { ReminderDueSubscriber } from './subscribers/reminder-due.subscriber.js';
import { SectionPublishedSubscriber } from './subscribers/section-published.subscriber.js';

@Module({
  imports: [TypeOrmModule.forFeature([Notification]), EventsModule],
  controllers: [NotificationsController],
  providers: [
    NotificationsService,
    ReminderJob,
    BookingConfirmedSubscriber,
    BonusAwardedSubscriber,
    ReminderDueSubscriber,
    SectionPublishedSubscriber,
    PromotionPublishedSubscriber,
  ],
})
export class NotificationsModule implements OnModuleInit, OnModuleDestroy {
  constructor(
    private readonly publisher: DomainEventPublisher,
    private readonly bookingConfirmed: BookingConfirmedSubscriber,
    private readonly bonusAwarded: BonusAwardedSubscriber,
    private readonly reminderDue: ReminderDueSubscriber,
    private readonly sectionPublished: SectionPublishedSubscriber,
    private readonly promotionPublished: PromotionPublishedSubscriber,
  ) {}

  /** The one place that says who listens to which event. */
  onModuleInit(): void {
    this.publisher.subscribe('BookingConfirmed', this.bookingConfirmed);
    this.publisher.subscribe('BonusAwarded', this.bonusAwarded);
    this.publisher.subscribe('ReminderDue', this.reminderDue);
    this.publisher.subscribe('SectionPublished', this.sectionPublished);
    this.publisher.subscribe('PromotionPublished', this.promotionPublished);
  }

  /** Detaches the subscribers when the application shuts down, so none outlives its module. */
  onModuleDestroy(): void {
    this.publisher.unsubscribe('BookingConfirmed', this.bookingConfirmed);
    this.publisher.unsubscribe('BonusAwarded', this.bonusAwarded);
    this.publisher.unsubscribe('ReminderDue', this.reminderDue);
    this.publisher.unsubscribe('SectionPublished', this.sectionPublished);
    this.publisher.unsubscribe('PromotionPublished', this.promotionPublished);
  }
}
