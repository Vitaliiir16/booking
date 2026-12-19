import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SlotBookingsService } from '../bookings/slot-bookings.service.js';
import { definedOnly } from '../common/dto-helpers.js';
import { rethrowCatalogConflict } from './catalog-db-errors.js';
import type {
  CreateCenterDto,
  UpdateCenterDto,
} from './dto/admin-center.dto.js';
import { SportsCenter } from './sports-center.entity.js';

@Injectable()
export class CentersService {
  constructor(
    @InjectRepository(SportsCenter)
    private readonly centers: Repository<SportsCenter>,
    private readonly bookings: SlotBookingsService,
  ) {}

  /** Every centre, including inactive ones, with all halls. */
  list(): Promise<SportsCenter[]> {
    return this.centers.find({
      relations: { halls: true },
      order: { name: 'ASC' },
    });
  }

  async create(dto: CreateCenterDto): Promise<SportsCenter> {
    try {
      const saved = await this.centers.save(this.centers.create(dto));
      return await this.getOne(saved.id);
    } catch (error) {
      return rethrowCatalogConflict(error, 'A centre with this name exists');
    }
  }

  async update(id: string, dto: UpdateCenterDto): Promise<SportsCenter> {
    await this.getOne(id);
    const changes = definedOnly(dto);
    try {
      if (Object.keys(changes).length > 0)
        await this.centers.manager.transaction(async (manager) => {
          if (dto.active === false)
            await this.bookings.assertNoUpcomingConfirmed(manager, {
              by: 'center',
              id,
            });
          await manager.update(SportsCenter, { id }, changes);
        });
    } catch (error) {
      return rethrowCatalogConflict(error, 'A centre with this name exists');
    }
    return this.getOne(id);
  }

  private async getOne(id: string): Promise<SportsCenter> {
    const center = await this.centers.findOne({
      where: { id },
      relations: { halls: true },
    });
    if (!center) throw new NotFoundException('Centre not found');
    return center;
  }
}
