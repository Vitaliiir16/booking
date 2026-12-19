import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsInt, IsOptional, Max, Min } from 'class-validator';
import type { Notification } from '../notification.entity.js';
import type { NotificationType } from '../notification-enums.js';

export class NotificationDto {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  /** An application path, for example /bookings/<id>; null when there is nothing to open. */
  link: string | null;
  /** Null while unread. */
  readAt: Date | null;
  createdAt: Date;

  static from(notification: Notification): NotificationDto {
    return {
      id: notification.id,
      type: notification.type,
      title: notification.title,
      message: notification.message,
      link: notification.link,
      readAt: notification.readAt,
      createdAt: notification.createdAt,
    };
  }
}

export class UnreadCountDto {
  count: number;
}

export class MarkedReadDto {
  /** How many unread notifications were marked. */
  updated: number;
}

export class NotificationQueryDto {
  /** Only unread notifications. */
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    value === 'true' ? true : value === 'false' ? false : value,
  )
  @IsBoolean()
  unread?: boolean;

  /** Number of notifications to skip; a full page means the next one may exist. */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100_000)
  offset?: number;
}
