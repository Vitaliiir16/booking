import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SlotBookingsService } from '../bookings/slot-bookings.service.js';
import { definedOnly } from '../common/dto-helpers.js';
import { assertParentsActive } from './activation-guard.js';
import { rethrowCatalogConflict } from './catalog-db-errors.js';
import type { CreateHallDto, UpdateHallDto } from './dto/admin-hall.dto.js';
import { Hall } from './hall.entity.js';
import { SportsCenter } from './sports-center.entity.js';

@Injectable()
export class HallsService {
  constructor(
    @InjectRepository(Hall) private readonly halls: Repository<Hall>,
    @InjectRepository(SportsCenter)
    private readonly centers: Repository<SportsCenter>,
    private readonly bookings: SlotBookingsService,
  ) {}

  /** Every hall, including inactive ones. */
  list(): Promise<Hall[]> {
    return this.halls.find({
      relations: { center: true },
      order: { name: 'ASC' },
    });
  }

  async create(dto: CreateHallDto): Promise<Hall> {
    const center = await this.centers.findOneBy({ id: dto.centerId });
    if (!center) throw new NotFoundException('Centre not found');
    if (!center.active) throw new BadRequestException('The centre is inactive');
    try {
      const saved = await this.halls.save(this.halls.create(dto));
      return await this.getOne(saved.id);
    } catch (error) {
      return rethrowCatalogConflict(
        error,
        'This centre already has a hall with this name',
      );
    }
  }

  async update(id: string, dto: UpdateHallDto): Promise<Hall> {
    const hall = await this.getOne(id);
    const changes = definedOnly(dto);
    try {
      if (Object.keys(changes).length > 0)
        await this.halls.manager.transaction(async (manager) => {
          if (dto.active === true)
            await assertParentsActive(manager, [
              { label: 'centre', table: 'sports_centers', id: hall.centerId },
            ]);
          if (dto.active === false)
            await this.bookings.assertNoUpcomingConfirmed(manager, {
              by: 'hall',
              id,
            });
          await manager.update(Hall, { id }, changes);
        });
    } catch (error) {
      return rethrowCatalogConflict(
        error,
        'This centre already has a hall with this name',
      );
    }
    return this.getOne(id);
  }

  private async getOne(id: string): Promise<Hall> {
    const hall = await this.halls.findOne({
      where: { id },
      relations: { center: true },
    });
    if (!hall) throw new NotFoundException('Hall not found');
    return hall;
  }
}
