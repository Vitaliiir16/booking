import { Module } from '@nestjs/common';
import { DomainEventPublisher } from './domain-event-publisher.js';

/** Shared by the modules that publish events and the module that subscribes to them. */
@Module({
  providers: [DomainEventPublisher],
  exports: [DomainEventPublisher],
})
export class EventsModule {}
