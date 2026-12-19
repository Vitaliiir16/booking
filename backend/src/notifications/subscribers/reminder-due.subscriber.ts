import { Injectable } from '@nestjs/common';
import type { EntityManager } from 'typeorm';
import type { EventSubscriber } from '../../events/domain-event-publisher.js';
import type { ReminderDue } from '../../events/domain-events.js';
import { kyivDateTime } from '../kyiv-time.js';
import { NotificationsService } from '../notifications.service.js';

@Injectable()
export class ReminderDueSubscriber implements EventSubscriber<ReminderDue> {
  constructor(private readonly notifications: NotificationsService) {}

  handle(event: ReminderDue, manager: EntityManager): Promise<void> {
    return this.notifications.notifyUser(manager, event.userId, {
      type: 'REMINDER',
      title: 'Training starts soon',
      message: `${event.title} starts on ${kyivDateTime(event.slotStartsAt)}.`,
      link: `/bookings/${event.bookingId}`,
      eventKey: `reminder:${event.bookingId}`,
    });
  }
}
