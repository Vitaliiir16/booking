import type { Sport } from '../common/sport.js';
import type { LoyaltyTier } from '../users/user-enums.js';

/** A customer's booking was confirmed by checkout. */
export interface BookingConfirmed {
  type: 'BookingConfirmed';
  userId: string;
  bookingId: string;
  /** Section name, or the hall name for a whole-hall rental. */
  title: string;
  slotStartsAt: Date;
}

/** The loyalty ledger got a new entry for a confirmed booking. */
export interface BonusAwarded {
  type: 'BonusAwarded';
  userId: string;
  bookingId: string;
  points: number;
  tier: LoyaltyTier;
}

/** A confirmed booking starts within 24 hours (published by the reminder job). */
export interface ReminderDue {
  type: 'ReminderDue';
  userId: string;
  bookingId: string;
  title: string;
  slotStartsAt: Date;
}

/** An administrator announced a section. */
export interface SectionPublished {
  type: 'SectionPublished';
  sectionId: string;
  name: string;
  sport: Sport;
  hallName: string;
  centerName: string;
}

/** An administrator announced a promotion. A null sport means every customer. */
export interface PromotionPublished {
  type: 'PromotionPublished';
  promotionId: string;
  title: string;
  description: string;
  sport: Sport | null;
  startsAt: Date;
  endsAt: Date;
}

export type DomainEvent =
  | BookingConfirmed
  | BonusAwarded
  | ReminderDue
  | SectionPublished
  | PromotionPublished;

export type DomainEventType = DomainEvent['type'];
export type EventOf<T extends DomainEventType> = Extract<
  DomainEvent,
  { type: T }
>;
