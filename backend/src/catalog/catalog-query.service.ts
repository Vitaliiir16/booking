import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { Sport } from '../common/sport.js';
import { Repository, type SelectQueryBuilder } from 'typeorm';
import {
  SLOT_PAGE_SIZE,
  type HallQueryDto,
  type SectionQueryDto,
  type SlotQueryDto,
  type TrainerQueryDto,
} from './dto/catalog-queries.dto.js';
import { Hall } from './hall.entity.js';
import { ScheduleSlot } from './schedule-slot.entity.js';
import { Section } from './section.entity.js';
import { kyivDayClause } from './slot-day.js';
import { SportsCenter } from './sports-center.entity.js';
import { Trainer } from './trainer.entity.js';

/**
 * Public, read-only catalogue. An item is shown only while everything above it is
 * active: a section needs an active hall, centre and trainer, a slot needs its hall,
 * centre and (for a section slot) the section and trainer.
 */
@Injectable()
export class CatalogQueryService {
  constructor(
    @InjectRepository(SportsCenter)
    private readonly centers: Repository<SportsCenter>,
    @InjectRepository(Hall) private readonly halls: Repository<Hall>,
    @InjectRepository(Trainer) private readonly trainers: Repository<Trainer>,
    @InjectRepository(Section) private readonly sections: Repository<Section>,
    @InjectRepository(ScheduleSlot)
    private readonly slots: Repository<ScheduleSlot>,
  ) {}

  listCenters(): Promise<SportsCenter[]> {
    return this.activeCenters().orderBy('center.name', 'ASC').getMany();
  }

  async getCenter(id: string): Promise<SportsCenter> {
    const center = await this.activeCenters()
      .andWhere('center.id = :id', { id })
      .getOne();
    if (!center) throw new NotFoundException('Centre not found');
    return center;
  }

  listHalls(filters: HallQueryDto): Promise<Hall[]> {
    const query = this.activeHalls();
    if (filters.sport)
      query.andWhere('hall.sport = :sport', { sport: filters.sport });
    if (filters.centerId)
      query.andWhere('hall.centerId = :centerId', {
        centerId: filters.centerId,
      });
    return query
      .orderBy('center.name', 'ASC')
      .addOrderBy('hall.name', 'ASC')
      .getMany();
  }

  async getHall(id: string): Promise<Hall> {
    const hall = await this.activeHalls()
      .andWhere('hall.id = :id', { id })
      .getOne();
    if (!hall) throw new NotFoundException('Hall not found');
    return hall;
  }

  listTrainers(filters: TrainerQueryDto): Promise<Trainer[]> {
    const query = this.trainers
      .createQueryBuilder('trainer')
      .where('trainer.active = true');
    if (filters.sport)
      query.andWhere(':sport = ANY(trainer.sports)', { sport: filters.sport });
    return query.orderBy('trainer.name', 'ASC').getMany();
  }

  async getTrainer(
    id: string,
  ): Promise<{ trainer: Trainer; sections: Section[] }> {
    const trainer = await this.trainers.findOneBy({ id, active: true });
    if (!trainer) throw new NotFoundException('Trainer not found');
    const sections = await this.activeSections()
      .andWhere('section.trainerId = :id', { id })
      .orderBy('section.name', 'ASC')
      .getMany();
    return { trainer, sections };
  }

  listSections(filters: SectionQueryDto): Promise<Section[]> {
    const query = this.activeSections();
    if (filters.sport)
      query.andWhere('section.sport = :sport', { sport: filters.sport });
    if (filters.level)
      query.andWhere('section.level = :level', { level: filters.level });
    if (filters.ageCategory)
      query.andWhere('section.ageCategory = :ageCategory', {
        ageCategory: filters.ageCategory,
      });
    if (filters.centerId)
      query.andWhere('hall.centerId = :centerId', {
        centerId: filters.centerId,
      });
    return query.orderBy('section.name', 'ASC').getMany();
  }

  /**
   * Sections an administrator announced since `since`, still bookable (whole chain active),
   * for the given sports; newest first. Feeds the Offers page.
   */
  listAnnouncedSections(
    sports: Sport[],
    since: Date,
    limit: number,
  ): Promise<Section[]> {
    return this.activeSections()
      .andWhere('section.publishedAt >= :since', { since })
      .andWhere('section.sport = ANY (:sports)', { sports })
      .orderBy('section.publishedAt', 'DESC')
      .addOrderBy('section.id', 'ASC')
      .limit(limit)
      .getMany();
  }

  async getSection(id: string): Promise<Section> {
    const section = await this.activeSections()
      .andWhere('section.id = :id', { id })
      .getOne();
    if (!section) throw new NotFoundException('Section not found');
    return section;
  }

  listSlots(filters: SlotQueryDto): Promise<ScheduleSlot[]> {
    const query = this.slots
      .createQueryBuilder('slot')
      .innerJoinAndSelect('slot.hall', 'hall')
      .innerJoinAndSelect('hall.center', 'center')
      .leftJoinAndSelect('slot.section', 'section')
      .leftJoinAndSelect('slot.trainer', 'trainer')
      .where('slot.active = true AND slot.startsAt > now()')
      .andWhere('hall.active = true AND center.active = true')
      .andWhere(
        '(slot.sectionId IS NULL OR (section.active = true AND trainer.active = true))',
      );
    if (filters.hallId)
      query.andWhere('slot.hallId = :hallId', { hallId: filters.hallId });
    if (filters.sectionId)
      query.andWhere('slot.sectionId = :sectionId', {
        sectionId: filters.sectionId,
      });
    if (filters.date)
      query.andWhere(kyivDayClause('slot.startsAt', 'date'), {
        date: filters.date,
      });
    return query
      .orderBy('slot.startsAt', 'ASC')
      .addOrderBy('slot.id', 'ASC')
      .skip(filters.offset ?? 0)
      .take(SLOT_PAGE_SIZE)
      .getMany();
  }

  private activeCenters(): SelectQueryBuilder<SportsCenter> {
    return this.centers
      .createQueryBuilder('center')
      .leftJoinAndSelect('center.halls', 'hall', 'hall.active = true')
      .where('center.active = true');
  }

  private activeHalls(): SelectQueryBuilder<Hall> {
    return this.halls
      .createQueryBuilder('hall')
      .innerJoinAndSelect('hall.center', 'center')
      .where('hall.active = true AND center.active = true');
  }

  private activeSections(): SelectQueryBuilder<Section> {
    return this.sections
      .createQueryBuilder('section')
      .innerJoinAndSelect('section.hall', 'hall')
      .innerJoinAndSelect('hall.center', 'center')
      .innerJoinAndSelect('section.trainer', 'trainer')
      .where('section.active = true AND trainer.active = true')
      .andWhere('hall.active = true AND center.active = true');
  }
}
