import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
} from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import {
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import { AdminPolicy } from '../auth/admin.policy.js';
import { SetTierDto } from './dto/set-tier.dto.js';
import { UserProfileDto } from './dto/user-profile.dto.js';
import { UsersService } from './users.service.js';

@ApiTags('admin')
@Controller('admin/users')
export class AdminUsersController {
  constructor(private readonly users: UsersService) {}

  @Can(AdminPolicy, 'manage')
  @Get()
  @ApiOkResponse({ type: [UserProfileDto] })
  @ApiForbiddenResponse({ description: 'Administrator role required' })
  async list(): Promise<UserProfileDto[]> {
    return (await this.users.list()).map((user) => UserProfileDto.from(user));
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
