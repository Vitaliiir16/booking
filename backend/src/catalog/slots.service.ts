import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SlotBookingsService } from '../bookings/slot-bookings.service.js';
import { definedOnly } from '../common/dto-helpers.js';
import { assertSlotParentsActive } from './activation-guard.js';
import { rethrowCatalogConflict } from './catalog-db-errors.js';
import type { CreateSlotDto, UpdateSlotDto } from './dto/admin-slot.dto.js';
import {
  SLOT_PAGE_SIZE,
  type SlotQueryDto,
} from './dto/catalog-queries.dto.js';
import { Hall } from './hall.entity.js';
import { lockSlotOwners } from './lock-slot-owners.js';
import { ScheduleSlot } from './schedule-slot.entity.js';
import { Section } from './section.entity.js';
import { kyivDayClause } from './slot-day.js';

const SLOT_RELATIONS = {
  hall: { center: true },
  section: true,
  trainer: true,
} as const;
const MAX_DURATION_MS = 24 * 60 * 60 * 1000;

@Injectable()
export class SlotsService {
  constructor(
    @InjectRepository(ScheduleSlot)
    private readonly slots: Repository<ScheduleSlot>,
    @InjectRepository(Hall) private readonly halls: Repository<Hall>,
    @InjectRepository(Section) private readonly sections: Repository<Section>,
    private readonly bookings: SlotBookingsService,
  ) {}

  /** Upcoming slots including inactive ones, soonest first, one page at a time. */
  list(filters: SlotQueryDto): Promise<ScheduleSlot[]> {
    const query = this.slots
      .createQueryBuilder('slot')
      .innerJoinAndSelect('slot.hall', 'hall')
      .innerJoinAndSelect('hall.center', 'center')
      .leftJoinAndSelect('slot.section', 'section')
      .leftJoinAndSelect('slot.trainer', 'trainer')
      .where('slot.startsAt > now()');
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

  async create(dto: CreateSlotDto): Promise<ScheduleSlot> {
    const startsAt = new Date(dto.startsAt);
    const endsAt = new Date(dto.endsAt);
    if (startsAt.getTime() <= Date.now())
      throw new BadRequestException('A slot must start in the future');
    if (endsAt <= startsAt)
      throw new BadRequestException('A slot must end after it starts');
    if (endsAt.getTime() - startsAt.getTime() > MAX_DURATION_MS)
      throw new BadRequestException('A slot can last at most 24 hours');

    const hall = await this.halls.findOne({
      where: { id: dto.hallId },
      relations: { center: true },
    });
    if (!hall) throw new NotFoundException('Hall not found');
    if (!hall.active || !hall.center.active)
      throw new BadRequestException('The hall or its centre is inactive');

    let trainerId: string | null = null;
    if (dto.sectionId) {
      const section = await this.sections.findOne({
        where: { id: dto.sectionId },
        relations: { trainer: true },
      });
      if (!section) throw new NotFoundException('Section not found');
      if (section.hallId !== hall.id)
        throw new BadRequestException('The section belongs to another hall');
      if (!section.active || !section.trainer.active)
        throw new BadRequestException('The section or its trainer is inactive');
      trainerId = section.trainerId;
    } else if (dto.capacity !== 1) {
      throw new BadRequestException('Renting a whole hall has capacity 1');
    }

    try {
      const saved = await this.slots.manager.transaction(async (manager) => {
        await lockSlotOwners(manager, hall.id, trainerId);
        return manager.save(
          manager.create(ScheduleSlot, {
            hallId: hall.id,
            sectionId: dto.sectionId ?? null,
            trainerId,
            startsAt,
            endsAt,
            capacity: dto.capacity,
            priceMinor: dto.priceMinor,
          }),
        );
      });
      return await this.getOne(saved.id);
    } catch (error) {
      return rethrowCatalogConflict(error, 'This slot already exists');
    }
  }

  async update(id: string, dto: UpdateSlotDto): Promise<ScheduleSlot> {
    const slot = await this.getOne(id);
    if (dto.capacity !== undefined && !slot.sectionId && dto.capacity !== 1)
      throw new BadRequestException('Renting a whole hall has capacity 1');
    const changes = definedOnly(dto);
    try {
      if (Object.keys(changes).length > 0)
        await this.slots.manager.transaction(async (manager) => {
          // Activating puts the slot back into the overlap constraints, and only
          // under parents that are active themselves (read after the slot lock).
          if (dto.active === true) {
            await lockSlotOwners(manager, slot.hallId, slot.trainerId);
            assertSlotParentsActive(
              await this.bookings.lockSlotWithParents(manager, id),
            );
          }
          // Capacity may not drop below the confirmed places, and a slot with
          // confirmed bookings stays active: both checks lock the slot row first.
          if (dto.active === false)
            await this.bookings.assertNoUpcomingConfirmed(manager, {
              by: 'slot',
              id,
            });
          if (dto.capacity !== undefined)
            await this.bookings.assertCapacityHolds(manager, id, dto.capacity);
          await manager.update(ScheduleSlot, { id }, changes);
        });
    } catch (error) {
      return rethrowCatalogConflict(error, 'This slot already exists');
    }
    return this.getOne(id);
  }

  private async getOne(id: string): Promise<ScheduleSlot> {
    const slot = await this.slots.findOne({
      where: { id },
      relations: SLOT_RELATIONS,
    });
    if (!slot) throw new NotFoundException('Slot not found');
    return slot;
  }
}
