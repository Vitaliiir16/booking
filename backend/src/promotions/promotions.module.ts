import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CatalogModule } from '../catalog/catalog.module.js';
import { EventsModule } from '../events/events.module.js';
import { UsersModule } from '../users/users.module.js';
import { Promotion } from './promotion.entity.js';
import {
  AdminPromotionsController,
  OffersController,
} from './promotions.controller.js';
import { PromotionsService } from './promotions.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([Promotion]),
    CatalogModule,
    EventsModule,
    UsersModule,
  ],
  controllers: [OffersController, AdminPromotionsController],
  providers: [PromotionsService],
})
export class PromotionsModule {}
