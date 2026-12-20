import { Body, Controller, Get, Header, HttpCode, Post } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import {
  ApiBadRequestResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { User } from '../users/user.entity.js';
import { AccountSecurityService } from './account-security.service.js';
import {
  ChangePasswordDto,
  CurrentPasswordDto,
  IssuedRecoveryKeyDto,
  RecoveryKeyStatusDto,
} from './dto/account-security.dto.js';

const NO_STORE = 'no-store';

/** Password and recovery key of the signed-in user. */
@ApiTags('account security')
@Controller('users/me')
export class AccountSecurityController {
  constructor(private readonly security: AccountSecurityService) {}

  @Can.Anyone()
  @Post('password')
  @HttpCode(204)
  @ApiNoContentResponse({
    description:
      'Password changed. Every session of the account, this one included, has ended',
  })
  @ApiBadRequestResponse({
    description: 'Weak new password, or the same as the current one',
  })
  @ApiUnauthorizedResponse({ description: 'Not signed in' })
  @ApiForbiddenResponse({ description: 'Current password is incorrect' })
  @ApiTooManyRequestsResponse({ description: 'Too many attempts' })
  changePassword(
    @CurrentUser() user: User,
    @Body() dto: ChangePasswordDto,
  ): Promise<void> {
    return this.security.changePassword(user, dto);
  }

  @Can.Anyone()
  @Get('recovery-key')
  @Header('Cache-Control', NO_STORE)
  @ApiOkResponse({
    type: RecoveryKeyStatusDto,
    description: 'Whether a key exists and since when; never the key',
  })
  @ApiUnauthorizedResponse({ description: 'Not signed in' })
  keyStatus(@CurrentUser('id') userId: string): Promise<RecoveryKeyStatusDto> {
    return this.security.keyStatus(userId);
  }

  @Can.Anyone()
  @Post('recovery-key')
  @Header('Cache-Control', NO_STORE)
  @ApiCreatedResponse({
    type: IssuedRecoveryKeyDto,
    description:
      'The new key, shown once. It replaces the previous key, if any; sessions stay',
  })
  @ApiUnauthorizedResponse({ description: 'Not signed in' })
  @ApiForbiddenResponse({ description: 'Current password is incorrect' })
  @ApiTooManyRequestsResponse({ description: 'Too many attempts' })
  generateKey(
    @CurrentUser() user: User,
    @Body() dto: CurrentPasswordDto,
  ): Promise<IssuedRecoveryKeyDto> {
    return this.security.regenerateKey(user, dto.currentPassword);
  }
}
