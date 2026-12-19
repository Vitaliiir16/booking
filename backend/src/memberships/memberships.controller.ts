import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { CurrentUser, Public } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { AdminPolicy } from '../auth/admin.policy.js';
import { PaymentDeclinedException } from '../payments/payment-declined.exception.js';
import { PaymentDto } from '../payments/dto/payment-response.dto.js';
import {
  CreatePlanDto,
  MembershipDto,
  MembershipPlanDto,
  PurchaseMembershipDto,
  PurchaseResultDto,
  UpdatePlanDto,
} from './dto/membership.dto.js';
import { MembershipPlansService } from './membership-plans.service.js';
import { MembershipsService } from './memberships.service.js';

@Public()
@ApiTags('memberships')
@Controller('membership-plans')
export class MembershipPlansController {
  constructor(private readonly plans: MembershipPlansService) {}

  @Get()
  @ApiOkResponse({ type: [MembershipPlanDto], description: 'Active plans' })
  async list(): Promise<MembershipPlanDto[]> {
    return (await this.plans.listActive()).map((p) =>
      MembershipPlanDto.from(p),
    );
  }
}

/** Every route needs a signed-in user and only ever touches that user's passes. */
@ApiTags('memberships')
@Controller('memberships')
export class MembershipsController {
  constructor(private readonly memberships: MembershipsService) {}

  @Can.Anyone()
  @Get('me')
  @ApiOkResponse({
    type: [MembershipDto],
    description:
      'Own passes including expired and cancelled ones, newest first',
  })
  async mine(@CurrentUser('id') userId: string): Promise<MembershipDto[]> {
    const now = new Date();
    return (await this.memberships.listMine(userId)).map((m) =>
      MembershipDto.from(m, now),
    );
  }

  @Can.Anyone()
  @Post()
  @ApiCreatedResponse({ type: PurchaseResultDto })
  @ApiResponse({
    status: 402,
    description: 'The simulated payment was declined; nothing was bought',
  })
  @ApiBadRequestResponse({
    description: 'Invalid body, or the company name does not fit the plan type',
  })
  @ApiNotFoundResponse({ description: 'Plan not found' })
  @ApiConflictResponse({
    description: 'The plan is inactive, or the user already has an active pass',
  })
  async purchase(
    @CurrentUser('id') userId: string,
    @Body() dto: PurchaseMembershipDto,
  ): Promise<PurchaseResultDto> {
    const result = await this.memberships.purchase(userId, dto);
    if (result.outcome === 'DECLINED')
      throw new PaymentDeclinedException(result.payment);
    return {
      membership: MembershipDto.from(result.membership, new Date()),
      payment: PaymentDto.from(result.payment),
    };
  }

  @Can.Anyone()
  @Post(':id/cancel')
  @HttpCode(200)
  @ApiOkResponse({ type: MembershipDto })
  @ApiNotFoundResponse({ description: 'No such pass of this user' })
  @ApiConflictResponse({ description: 'Only an active pass can be cancelled' })
  async cancel(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<MembershipDto> {
    return MembershipDto.from(
      await this.memberships.cancel(userId, id),
      new Date(),
    );
  }
}

@ApiTags('admin')
@ApiForbiddenResponse({ description: 'Administrator role required' })
@Controller('admin/membership-plans')
export class AdminMembershipPlansController {
  constructor(private readonly plans: MembershipPlansService) {}

  @Can(AdminPolicy, 'manage')
  @Get()
  @ApiOkResponse({
    type: [MembershipPlanDto],
    description: 'Includes inactive',
  })
  async list(): Promise<MembershipPlanDto[]> {
    return (await this.plans.listAll()).map((p) => MembershipPlanDto.from(p));
  }

  @Can(AdminPolicy, 'manage')
  @Post()
  @ApiCreatedResponse({ type: MembershipPlanDto })
  @ApiConflictResponse({ description: 'Name already used' })
  async create(@Body() dto: CreatePlanDto): Promise<MembershipPlanDto> {
    return MembershipPlanDto.from(await this.plans.create(dto));
  }

  @Can(AdminPolicy, 'manage')
  @Patch(':id')
  @ApiOkResponse({
    type: MembershipPlanDto,
    description: 'Changes apply to passes bought afterwards',
  })
  @ApiNotFoundResponse({ description: 'Plan not found' })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdatePlanDto,
  ): Promise<MembershipPlanDto> {
    return MembershipPlanDto.from(await this.plans.update(id, dto));
  }
}
