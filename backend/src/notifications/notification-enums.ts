export const NOTIFICATION_TYPES = [
  'BOOKING_CONFIRMED',
  'BONUS_AWARDED',
  'REMINDER',
  'NEW_SECTION',
  'PROMOTION',
] as const;

export type NotificationType = (typeof NOTIFICATION_TYPES)[number];
