import { Injectable } from '@nestjs/common';
import type { EntityManager } from 'typeorm';
import { sportLabel } from '../../common/sport.js';
import type { EventSubscriber } from '../../events/domain-event-publisher.js';
import type { SectionPublished } from '../../events/domain-events.js';
import { NotificationsService } from '../notifications.service.js';

/** Tells the customers who prefer the section's sport. Others get nothing. */
@Injectable()
export class SectionPublishedSubscriber implements EventSubscriber<SectionPublished> {
  constructor(private readonly notifications: NotificationsService) {}

  handle(event: SectionPublished, manager: EntityManager): Promise<void> {
    return this.notifications.notifyCustomers(manager, event.sport, {
      type: 'NEW_SECTION',
      title: `New section: ${event.name}`,
      message: `${sportLabel(event.sport)} in ${event.hallName}, ${event.centerName}.`,
      link: `/sections/${event.sectionId}`,
      eventKey: `section:${event.sectionId}`,
    });
  }
}
