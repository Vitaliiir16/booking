import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, type EntityManager, type Repository } from 'typeorm';
import type { Sport } from '../common/sport.js';
import { Notification } from './notification.entity.js';
import type { NotificationType } from './notification-enums.js';

export const NOTIFICATION_PAGE_SIZE = 200;

export interface NewNotification {
  type: NotificationType;
  title: string;
  message: string;
  link: string | null;
  /** Together with the user it identifies the notification; a repeat is ignored. */
  eventKey: string;
}

@Injectable()
export class NotificationsService {
  constructor(
    @InjectRepository(Notification)
    private readonly notifications: Repository<Notification>,
  ) {}

  /** Saves a message for one user in the caller's transaction; ignores a repeat of the same event. */
  async notifyUser(
    manager: EntityManager,
    userId: string,
    notification: NewNotification,
  ): Promise<void> {
    await manager.query(
      `INSERT INTO notifications (user_id, type, title, message, link, event_key)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (user_id, event_key) DO NOTHING`,
      [
        userId,
        notification.type,
        notification.title,
        notification.message,
        notification.link,
        notification.eventKey,
      ],
    );
  }

  /**
   * Saves a message for every customer interested in the sport, in one statement (a null
   * sport means every customer). Only customers: an administrator is not an audience.
   * Ignores customers that already got this event.
   */
  async notifyCustomers(
    manager: EntityManager,
    sport: Sport | null,
    notification: NewNotification,
  ): Promise<void> {
    await manager.query(
      `INSERT INTO notifications (user_id, type, title, message, link, event_key)
       SELECT id, $1, $2, $3, $4, $5 FROM users
       WHERE role = 'CUSTOMER' AND ($6::text IS NULL OR $6::text = ANY (preferred_sports))
       ON CONFLICT (user_id, event_key) DO NOTHING`,
      [
        notification.type,
        notification.title,
        notification.message,
        notification.link,
        notification.eventKey,
        sport,
      ],
    );
  }

  /** The user's own messages, newest first. */
  listMine(
    userId: string,
    options: { unreadOnly: boolean; offset: number },
  ): Promise<Notification[]> {
    const query = this.notifications
      .createQueryBuilder('n')
      .where('n.user_id = :userId', { userId })
      .orderBy('n.created_at', 'DESC')
      .addOrderBy('n.id', 'DESC')
      .offset(options.offset)
      .limit(NOTIFICATION_PAGE_SIZE);
    if (options.unreadOnly) query.andWhere('n.read_at IS NULL');
    return query.getMany();
  }

  countUnread(userId: string): Promise<number> {
    return this.notifications.countBy({ userId, readAt: IsNull() });
  }

  /**
   * One statement, so two parallel requests cannot disagree: the first read time is kept
   * (a repeat changes nothing). Another user's id looks the same as an unknown one: 404.
   */
  async markRead(userId: string, id: string): Promise<Notification> {
    const result = await this.notifications
      .createQueryBuilder()
      .update(Notification)
      .set({ readAt: () => 'COALESCE(read_at, now())' })
      .where('id = :id AND user_id = :userId', { id, userId })
      .execute();
    if (!result.affected) throw new NotFoundException('Notification not found');
    return this.notifications.findOneByOrFail({ id, userId });
  }

  /** Marks every unread message of the user and returns how many changed. */
  async markAllRead(userId: string): Promise<number> {
    const result = await this.notifications
      .createQueryBuilder()
      .update(Notification)
      .set({ readAt: () => 'now()' })
      .where('user_id = :userId AND read_at IS NULL', { userId })
      .execute();
    return result.affected ?? 0;
  }
}
