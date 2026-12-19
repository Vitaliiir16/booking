import { Injectable } from '@nestjs/common';
import type { EntityManager } from 'typeorm';
import type { EventSubscriber } from '../../events/domain-event-publisher.js';
import type { PromotionPublished } from '../../events/domain-events.js';
import { kyivDateTime } from '../kyiv-time.js';
import { NotificationsService } from '../notifications.service.js';

const MAX_DESCRIPTION = 200;

/** A promotion with a sport goes to customers who prefer it, one without a sport to every customer. */
@Injectable()
export class PromotionPublishedSubscriber implements EventSubscriber<PromotionPublished> {
  constructor(private readonly notifications: NotificationsService) {}

  handle(event: PromotionPublished, manager: EntityManager): Promise<void> {
    const description =
      event.description.length > MAX_DESCRIPTION
        ? `${event.description.slice(0, MAX_DESCRIPTION)}...`
        : event.description;
    return this.notifications.notifyCustomers(manager, event.sport, {
      type: 'PROMOTION',
      title: `Promotion: ${event.title}`,
      message:
        `${description} Valid ${kyivDateTime(event.startsAt)} - ${kyivDateTime(event.endsAt)}.`.trim(),
      link: '/offers',
      eventKey: `promotion:${event.promotionId}`,
    });
  }
}
