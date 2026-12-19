import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SlotBookingsService } from '../bookings/slot-bookings.service.js';
import { definedOnly } from '../common/dto-helpers.js';
import { rethrowCatalogConflict } from './catalog-db-errors.js';
import type {
  CreateTrainerDto,
  UpdateTrainerDto,
} from './dto/admin-trainer.dto.js';
import { Trainer } from './trainer.entity.js';

@Injectable()
export class TrainersService {
  constructor(
    @InjectRepository(Trainer) private readonly trainers: Repository<Trainer>,
    private readonly bookings: SlotBookingsService,
  ) {}

  /** Every trainer, including inactive ones. */
  list(): Promise<Trainer[]> {
    return this.trainers.find({ order: { name: 'ASC' } });
  }

  async create(dto: CreateTrainerDto): Promise<Trainer> {
    try {
      return await this.trainers.save(this.trainers.create(dto));
    } catch (error) {
      return rethrowCatalogConflict(error, 'A trainer with this name exists');
    }
  }

  async update(id: string, dto: UpdateTrainerDto): Promise<Trainer> {
    await this.getOne(id);
    const changes = definedOnly(dto);
    try {
      if (Object.keys(changes).length > 0)
        await this.trainers.manager.transaction(async (manager) => {
          if (dto.active === false)
            await this.bookings.assertNoUpcomingConfirmed(manager, {
              by: 'trainer',
              id,
            });
          await manager.update(Trainer, { id }, changes);
        });
    } catch (error) {
      return rethrowCatalogConflict(error, 'A trainer with this name exists');
    }
    return this.getOne(id);
  }

  private async getOne(id: string): Promise<Trainer> {
    const trainer = await this.trainers.findOneBy({ id });
    if (!trainer) throw new NotFoundException('Trainer not found');
    return trainer;
  }
}
