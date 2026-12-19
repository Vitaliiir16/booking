import { Injectable } from '@nestjs/common';
import type { EntityManager } from 'typeorm';
import type { DomainEvent, DomainEventType, EventOf } from './domain-events.js';

/** An observer of one kind of domain event. */
export interface EventSubscriber<E extends DomainEvent> {
  /**
   * Runs inside the publisher's transaction (`manager`). An error rolls the whole business
   * operation back, so a subscriber must be idempotent and must not call outside services.
   */
  handle(event: E, manager: EntityManager): Promise<void>;
}

/**
 * Observer pattern: the subject. Business code (checkout, the reminder job, the admin
 * publish actions) announces what happened and knows nothing about who reacts to it.
 * Delivery is synchronous and uses the caller's transaction manager, so a notification is
 * saved or lost together with the change that caused it. No broker, no queue.
 */
@Injectable()
export class DomainEventPublisher {
  private readonly subscribers = new Map<
    DomainEventType,
    EventSubscriber<DomainEvent>[]
  >();

  /** Registers the subscriber for one event type; registering the same one again changes nothing. */
  subscribe<T extends DomainEventType>(
    type: T,
    subscriber: EventSubscriber<EventOf<T>>,
  ): void {
    const list = this.subscribers.get(type) ?? [];
    // Safe: the list for `type` only ever receives events whose type is `type`.
    const registered = subscriber as EventSubscriber<DomainEvent>;
    if (list.includes(registered)) return;
    // A new array each time, so a publish in progress keeps iterating over the list it started with.
    this.subscribers.set(type, [...list, registered]);
  }

  /** Stops delivering events of this type to the subscriber; unknown subscribers are ignored. */
  unsubscribe<T extends DomainEventType>(
    type: T,
    subscriber: EventSubscriber<EventOf<T>>,
  ): void {
    const list = this.subscribers.get(type) ?? [];
    this.subscribers.set(
      type,
      list.filter((s) => s !== (subscriber as EventSubscriber<DomainEvent>)),
    );
  }

  /** Notifies the subscribers of the event's type, one after another, in subscription order. */
  async publish(event: DomainEvent, manager: EntityManager): Promise<void> {
    for (const subscriber of this.subscribers.get(event.type) ?? [])
      await subscriber.handle(event, manager);
  }
}
