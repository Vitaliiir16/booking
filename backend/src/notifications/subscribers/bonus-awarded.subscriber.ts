import { Injectable } from '@nestjs/common';
import type { EntityManager } from 'typeorm';
import type { EventSubscriber } from '../../events/domain-event-publisher.js';
import type { BonusAwarded } from '../../events/domain-events.js';
import { NotificationsService } from '../notifications.service.js';

@Injectable()
export class BonusAwardedSubscriber implements EventSubscriber<BonusAwarded> {
  constructor(private readonly notifications: NotificationsService) {}

  handle(event: BonusAwarded, manager: EntityManager): Promise<void> {
    return this.notifications.notifyUser(manager, event.userId, {
      type: 'BONUS_AWARDED',
      title: 'Bonus points added',
      message: `+${event.points} bonus points for your booking.`,
      link: '/loyalty',
      eventKey: `bonus:${event.bookingId}`,
    });
  }
}
