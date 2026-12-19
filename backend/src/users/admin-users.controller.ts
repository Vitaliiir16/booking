import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Query,
} from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import {
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import { AdminPolicy } from '../auth/admin.policy.js';
import { AdminUsersQueryDto } from './dto/admin-users-query.dto.js';
import { SetTierDto } from './dto/set-tier.dto.js';
import { AdminUsersPageDto, UserProfileDto } from './dto/user-profile.dto.js';
import { UsersService } from './users.service.js';

@ApiTags('admin')
@Controller('admin/users')
export class AdminUsersController {
  constructor(private readonly users: UsersService) {}

  @Can(AdminPolicy, 'manage')
  @Get()
  @ApiOkResponse({
    type: AdminUsersPageDto,
    description:
      'One page (50) of users, newest account first; search matches the name or e-mail, total counts all matches',
  })
  @ApiForbiddenResponse({ description: 'Administrator role required' })
  async list(@Query() query: AdminUsersQueryDto): Promise<AdminUsersPageDto> {
    const { items, total } = await this.users.search(query);
    return { items: items.map((user) => UserProfileDto.from(user)), total };
  }

  @Can(AdminPolicy, 'manage')
  @Patch(':id/tier')
  @ApiOkResponse({ type: UserProfileDto })
  @ApiNotFoundResponse({ description: 'No such user' })
  @ApiForbiddenResponse({ description: 'Administrator role required' })
  async setTier(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SetTierDto,
  ): Promise<UserProfileDto> {
    return UserProfileDto.from(await this.users.setLoyaltyTier(id, dto.tier));
  }
}
