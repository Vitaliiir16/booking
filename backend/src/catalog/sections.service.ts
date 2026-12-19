import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SlotBookingsService } from '../bookings/slot-bookings.service.js';
import { definedOnly } from '../common/dto-helpers.js';
import { DomainEventPublisher } from '../events/domain-event-publisher.js';
import { assertParentsActive } from './activation-guard.js';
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
    private readonly events: DomainEventPublisher,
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
    const section = await this.getOne(id);
    const changes = definedOnly(dto);
    try {
      if (Object.keys(changes).length > 0)
        await this.sections.manager.transaction(async (manager) => {
          if (dto.active === true)
            await assertParentsActive(manager, [
              {
                label: 'centre',
                table: 'sports_centers',
                id: section.hall.centerId,
              },
              { label: 'hall', table: 'halls', id: section.hallId },
              { label: 'trainer', table: 'trainers', id: section.trainerId },
            ]);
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

  /**
   * Announces the section once: customers who prefer its sport get a notification, in the
   * same transaction as the announcement date. The row lock makes a second, parallel
   * announcement wait and then fail, so nobody is notified twice.
   */
  async publish(id: string): Promise<Section> {
    await this.sections.manager.transaction(async (manager) => {
      await manager.query('SELECT id FROM sections WHERE id = $1 FOR UPDATE', [
        id,
      ]);
      const section = await manager.findOne(Section, {
        where: { id },
        relations: { hall: { center: true }, trainer: true },
      });
      if (!section) throw new NotFoundException('Section not found');
      if (section.publishedAt)
        throw new ConflictException('The section was already announced');
      if (
        !section.active ||
        !section.trainer.active ||
        !section.hall.active ||
        !section.hall.center.active
      )
        throw new ConflictException(
          'An inactive section, or one under an inactive hall, centre or trainer, cannot be announced',
        );
      await manager.update(Section, { id }, { publishedAt: new Date() });
      await this.events.publish(
        {
          type: 'SectionPublished',
          sectionId: id,
          name: section.name,
          sport: section.sport,
          hallName: section.hall.name,
          centerName: section.hall.center.name,
        },
        manager,
      );
    });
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
