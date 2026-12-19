import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { definedOnly } from '../common/dto-helpers.js';
import type { CreatePlanDto, UpdatePlanDto } from './dto/membership.dto.js';
import { MembershipPlan } from './membership-plan.entity.js';

const UNIQUE_VIOLATION = '23505';

function rethrowDuplicateName(error: unknown): never {
  if (
    error instanceof QueryFailedError &&
    (error.driverError as { code?: string } | undefined)?.code ===
      UNIQUE_VIOLATION
  )
    throw new ConflictException('A plan with this name exists');
  throw error;
}

@Injectable()
export class MembershipPlansService {
  constructor(
    @InjectRepository(MembershipPlan)
    private readonly plans: Repository<MembershipPlan>,
  ) {}

  listActive(): Promise<MembershipPlan[]> {
    return this.plans.find({
      where: { active: true },
      order: { priceMinor: 'ASC', name: 'ASC' },
    });
  }

  listAll(): Promise<MembershipPlan[]> {
    return this.plans.find({ order: { priceMinor: 'ASC', name: 'ASC' } });
  }

  async create(dto: CreatePlanDto): Promise<MembershipPlan> {
    try {
      return await this.plans.save(
        this.plans.create({
          name: dto.name,
          type: dto.type,
          priceMinor: dto.priceMinor,
          validDays: dto.validDays,
          visitLimit: dto.type === 'SINGLE' ? 1 : null,
        }),
      );
    } catch (error) {
      return rethrowDuplicateName(error);
    }
  }

  async update(id: string, dto: UpdatePlanDto): Promise<MembershipPlan> {
    const changes = definedOnly(dto);
    try {
      if (Object.keys(changes).length > 0) {
        const result = await this.plans.update({ id }, changes);
        if (result.affected === 0)
          throw new NotFoundException('Plan not found');
      }
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      return rethrowDuplicateName(error);
    }
    const plan = await this.plans.findOneBy({ id });
    if (!plan) throw new NotFoundException('Plan not found');
    return plan;
  }
}
