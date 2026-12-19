import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, type EntityManager } from 'typeorm';
import type { Sport } from '../common/sport.js';
import { DomainEventPublisher } from '../events/domain-event-publisher.js';
import type {
  CreatePromotionDto,
  UpdatePromotionDto,
} from './dto/promotion.dto.js';
import { Promotion } from './promotion.entity.js';

const PERIOD_ERROR = 'The promotion must end after it starts';
const OFFERS_LIMIT = 50;

@Injectable()
export class PromotionsService {
  constructor(
    @InjectRepository(Promotion)
    private readonly promotions: Repository<Promotion>,
    private readonly events: DomainEventPublisher,
  ) {}

  /** Every promotion, drafts and inactive ones included, newest first. */
  listAll(): Promise<Promotion[]> {
    return this.promotions.find({
      order: { createdAt: 'DESC', id: 'DESC' },
    });
  }

  create(dto: CreatePromotionDto): Promise<Promotion> {
    const startsAt = new Date(dto.startsAt);
    const endsAt = new Date(dto.endsAt);
    if (endsAt <= startsAt) throw new BadRequestException(PERIOD_ERROR);
    return this.promotions.save(
      this.promotions.create({
        title: dto.title,
        description: dto.description,
        sport: dto.sport ?? null,
        startsAt,
        endsAt,
      }),
    );
  }

  /**
   * Edits or switches a promotion on or off. The row is locked so the period check sees the
   * stored dates, and a parallel publish waits for it.
   */
  async update(id: string, dto: UpdatePromotionDto): Promise<Promotion> {
    return this.promotions.manager.transaction(async (manager) => {
      const promotion = await this.lock(manager, id);
      const changes = {
        ...(dto.title !== undefined && { title: dto.title }),
        ...(dto.description !== undefined && { description: dto.description }),
        ...(dto.startsAt !== undefined && { startsAt: new Date(dto.startsAt) }),
        ...(dto.endsAt !== undefined && { endsAt: new Date(dto.endsAt) }),
        ...(dto.active !== undefined && { active: dto.active }),
      };
      const startsAt = changes.startsAt ?? promotion.startsAt;
      const endsAt = changes.endsAt ?? promotion.endsAt;
      if (endsAt <= startsAt) throw new BadRequestException(PERIOD_ERROR);
      return manager.save(Object.assign(promotion, changes));
    });
  }

  /**
   * Announces the promotion once: matching customers get a notification, in the same
   * transaction as the announcement date. A second or parallel call fails with 409.
   */
  async publish(id: string): Promise<Promotion> {
    return this.promotions.manager.transaction(async (manager) => {
      const promotion = await this.lock(manager, id);
      if (promotion.publishedAt)
        throw new ConflictException('The promotion was already announced');
      if (!promotion.active)
        throw new ConflictException(
          'An inactive promotion cannot be announced',
        );
      if (promotion.endsAt <= new Date())
        throw new ConflictException('The promotion has already ended');
      promotion.publishedAt = new Date();
      await manager.save(promotion);
      await this.events.publish(
        {
          type: 'PromotionPublished',
          promotionId: promotion.id,
          title: promotion.title,
          description: promotion.description,
          sport: promotion.sport,
          startsAt: promotion.startsAt,
          endsAt: promotion.endsAt,
        },
        manager,
      );
      return promotion;
    });
  }

  /**
   * Announced, active and running promotions for these sports, plus those meant for
   * everyone (no sport). A customer without preferred sports sees only the latter.
   */
  listOffers(sports: Sport[], now: Date): Promise<Promotion[]> {
    return this.promotions
      .createQueryBuilder('p')
      .where('p.active = true AND p.published_at IS NOT NULL')
      .andWhere('p.starts_at <= :now AND p.ends_at > :now', { now })
      .andWhere('(p.sport IS NULL OR p.sport = ANY (:sports))', { sports })
      .orderBy('p.ends_at', 'ASC')
      .addOrderBy('p.id', 'ASC')
      .limit(OFFERS_LIMIT)
      .getMany();
  }

  private async lock(manager: EntityManager, id: string): Promise<Promotion> {
    const promotion = await manager.findOne(Promotion, {
      where: { id },
      lock: { mode: 'pessimistic_write' },
    });
    if (!promotion) throw new NotFoundException('Promotion not found');
    return promotion;
  }
}
