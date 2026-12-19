import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SlotBookingsService } from '../bookings/slot-bookings.service.js';
import { definedOnly } from '../common/dto-helpers.js';
import { rethrowCatalogConflict } from './catalog-db-errors.js';
import type {
  CreateSectionDto,
  UpdateSectionDto,
} from './dto/admin-section.dto.js';
import { Hall } from './hall.entity.js';
import { Section } from './section.entity.js';
import { Trainer } from './trainer.entity.js';

const DUPLICATE = 'This hall already has a section with this name';

@Injectable()
export class SectionsService {
  constructor(
    @InjectRepository(Section) private readonly sections: Repository<Section>,
    @InjectRepository(Hall) private readonly halls: Repository<Hall>,
    @InjectRepository(Trainer) private readonly trainers: Repository<Trainer>,
    private readonly bookings: SlotBookingsService,
  ) {}

  /** Every section, including inactive ones. */
  list(): Promise<Section[]> {
    return this.sections.find({
      relations: { hall: { center: true }, trainer: true },
      order: { name: 'ASC' },
    });
  }

  async create(dto: CreateSectionDto): Promise<Section> {
    const hall = await this.halls.findOne({
      where: { id: dto.hallId },
      relations: { center: true },
    });
    if (!hall) throw new NotFoundException('Hall not found');
    const trainer = await this.trainers.findOneBy({ id: dto.trainerId });
    if (!trainer) throw new NotFoundException('Trainer not found');
    if (!hall.active || !hall.center.active)
      throw new BadRequestException('The hall or its centre is inactive');
    if (!trainer.active)
      throw new BadRequestException('The trainer is inactive');

    // A section is trained in a hall built for its sport by a trainer who coaches it.
    if (hall.sport !== dto.sport)
      throw new BadRequestException(
        `The hall is for ${hall.sport}, not ${dto.sport}`,
      );
    if (!trainer.sports.includes(dto.sport))
      throw new BadRequestException(`The trainer does not coach ${dto.sport}`);

    try {
      const saved = await this.sections.save(this.sections.create(dto));
      return await this.getOne(saved.id);
    } catch (error) {
      return rethrowCatalogConflict(error, DUPLICATE);
    }
  }

  async update(id: string, dto: UpdateSectionDto): Promise<Section> {
    await this.getOne(id);
    const changes = definedOnly(dto);
    try {
      if (Object.keys(changes).length > 0)
        await this.sections.manager.transaction(async (manager) => {
          if (dto.active === false)
            await this.bookings.assertNoUpcomingConfirmed(manager, {
              by: 'section',
              id,
            });
          await manager.update(Section, { id }, changes);
        });
    } catch (error) {
      return rethrowCatalogConflict(error, DUPLICATE);
    }
    return this.getOne(id);
  }

  private async getOne(id: string): Promise<Section> {
    const section = await this.sections.findOne({
      where: { id },
      relations: { hall: { center: true }, trainer: true },
    });
    if (!section) throw new NotFoundException('Section not found');
    return section;
  }
}
