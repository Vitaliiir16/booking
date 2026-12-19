import { Controller, Get, Query } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { UsersService } from '../users/users.service.js';
import {
  LoyaltyEntryDto,
  LoyaltyHistoryQueryDto,
  LoyaltySummaryDto,
  TierInfoDto,
} from './dto/loyalty.dto.js';
import { LoyaltyService } from './loyalty.service.js';
import { allStrategies } from './strategies/pricing-strategies.js';

/** Every route reads only the signed-in user's own card, balance and awards. */
@ApiTags('loyalty')
@Controller('loyalty')
export class LoyaltyController {
  constructor(
    private readonly loyalty: LoyaltyService,
    private readonly users: UsersService,
  ) {}

  @Can.Anyone()
  @Get('me')
  @ApiOkResponse({ type: LoyaltySummaryDto })
  async summary(@CurrentUser('id') userId: string): Promise<LoyaltySummaryDto> {
    const [user, balance] = await Promise.all([
      this.users.findById(userId),
      this.loyalty.balance(userId),
    ]);
    return {
      tier: user?.loyaltyTier ?? 'STANDARD',
      balance,
      tiers: allStrategies().map((strategy) => TierInfoDto.from(strategy)),
    };
  }

  @Can.Anyone()
  @Get('me/entries')
  @ApiOkResponse({
    type: [LoyaltyEntryDto],
    description: 'Own awards, newest first, 200 per page (offset query)',
  })
  async entries(
    @CurrentUser('id') userId: string,
    @Query() query: LoyaltyHistoryQueryDto,
  ): Promise<LoyaltyEntryDto[]> {
    const rows = await this.loyalty.history(userId, query.offset ?? 0);
    return rows.map((row) => LoyaltyEntryDto.from(row));
  }
}
