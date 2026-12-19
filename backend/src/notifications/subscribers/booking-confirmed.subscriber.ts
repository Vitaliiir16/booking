import { Injectable } from '@nestjs/common';
import type { EntityManager } from 'typeorm';
import type { EventSubscriber } from '../../events/domain-event-publisher.js';
import type { BookingConfirmed } from '../../events/domain-events.js';
import { kyivDateTime } from '../kyiv-time.js';
import { NotificationsService } from '../notifications.service.js';

@Injectable()
export class BookingConfirmedSubscriber implements EventSubscriber<BookingConfirmed> {
  constructor(private readonly notifications: NotificationsService) {}

  handle(event: BookingConfirmed, manager: EntityManager): Promise<void> {
    return this.notifications.notifyUser(manager, event.userId, {
      type: 'BOOKING_CONFIRMED',
      title: 'Booking confirmed',
      message: `${event.title}, ${kyivDateTime(event.slotStartsAt)}.`,
      link: `/bookings/${event.bookingId}`,
      eventKey: `booking-confirmed:${event.bookingId}`,
    });
  }
}
