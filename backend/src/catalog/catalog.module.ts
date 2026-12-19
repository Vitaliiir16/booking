import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BookingsModule } from '../bookings/bookings.module.js';
import { EventsModule } from '../events/events.module.js';
import {
  AdminCentersController,
  AdminHallsController,
  AdminSectionsController,
  AdminSlotsController,
  AdminTrainersController,
} from './admin-catalog.controllers.js';
import { CatalogController } from './catalog.controller.js';
import { CatalogQueryService } from './catalog-query.service.js';
import { CentersService } from './centers.service.js';
import { HallsService } from './halls.service.js';
import { Hall } from './hall.entity.js';
import { ScheduleSlot } from './schedule-slot.entity.js';
import { Section } from './section.entity.js';
import { SectionsService } from './sections.service.js';
import { SlotsService } from './slots.service.js';
import { SportsCenter } from './sports-center.entity.js';
import { Trainer } from './trainer.entity.js';
import { TrainersService } from './trainers.service.js';

@Module({
  imports: [
    BookingsModule,
    EventsModule,
    TypeOrmModule.forFeature([
      SportsCenter,
      Hall,
      Trainer,
      Section,
      ScheduleSlot,
    ]),
  ],
  controllers: [
    CatalogController,
    AdminCentersController,
    AdminHallsController,
    AdminTrainersController,
    AdminSectionsController,
    AdminSlotsController,
  ],
  providers: [
    CatalogQueryService,
    CentersService,
    HallsService,
    TrainersService,
    SectionsService,
    SlotsService,
  ],
  exports: [CatalogQueryService],
})
export class CatalogModule {}
