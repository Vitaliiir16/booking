import { Controller, Get } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { ApiForbiddenResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { AdminPolicy } from '../auth/admin.policy.js';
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
}
