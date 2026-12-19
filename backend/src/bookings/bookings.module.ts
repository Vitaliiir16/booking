import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScheduleSlot } from '../catalog/schedule-slot.entity.js';
import { EventsModule } from '../events/events.module.js';
import { LoyaltyEntry } from '../loyalty/loyalty-entry.entity.js';
import { LoyaltyModule } from '../loyalty/loyalty.module.js';
import { Membership } from '../memberships/membership.entity.js';
import { MembershipsModule } from '../memberships/memberships.module.js';
import { Payment } from '../payments/payment.entity.js';
import { PaymentsModule } from '../payments/payments.module.js';
import { UsersModule } from '../users/users.module.js';
import { AdminBookingsController } from './admin-bookings.controller.js';
import { AdminBookingsService } from './admin-bookings.service.js';
import { BookingExpiryJob } from './booking-expiry.job.js';
import { Booking } from './booking.entity.js';
import { BookingsController } from './bookings.controller.js';
import { BookingsService } from './bookings.service.js';
import { CheckoutFacade } from './checkout/checkout.facade.js';
import { SlotBookingsService } from './slot-bookings.service.js';

/** Imported by the catalogue (not the other way round) to learn about booked places. */
@Module({
  imports: [
    TypeOrmModule.forFeature([
      Booking,
      ScheduleSlot,
      // Read by the admin overview only.
      Payment,
      LoyaltyEntry,
      Membership,
    ]),
    PaymentsModule,
    MembershipsModule,
    LoyaltyModule,
    UsersModule,
    EventsModule,
  ],
  controllers: [BookingsController, AdminBookingsController],
  providers: [
    BookingsService,
    AdminBookingsService,
    SlotBookingsService,
    CheckoutFacade,
    BookingExpiryJob,
  ],
  exports: [SlotBookingsService],
})
export class BookingsModule {}
