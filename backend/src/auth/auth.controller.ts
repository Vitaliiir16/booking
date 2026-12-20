import {
  Body,
  Controller,
  Header,
  HttpCode,
  Ip,
  Post,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import { Public } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import {
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiBadRequestResponse,
  ApiOkResponse,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { ThrottlerGuard } from '@nestjs/throttler';
import { UserProfileDto } from '../users/dto/user-profile.dto.js';
import { AccountSecurityService } from './account-security.service.js';
import { AuthService } from './auth.service.js';
import {
  RecoveryKeyDto,
  RegisteredDto,
  ResetPasswordDto,
} from './dto/account-security.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly security: AccountSecurityService,
  ) {}

  @Public()
  @UseGuards(ThrottlerGuard)
  @Post('register')
  @Header('Cache-Control', 'no-store')
  @ApiCreatedResponse({
    type: RegisteredDto,
    description:
      'Account created and signed in. The recovery key is shown once and cannot be read again',
  })
  @ApiConflictResponse({ description: 'Email is already registered' })
  @ApiTooManyRequestsResponse({ description: 'Too many attempts' })
  async register(@Body() dto: RegisterDto): Promise<RegisteredDto> {
    const { user, recoveryKey } = await this.auth.register(dto);
    return { user: UserProfileDto.from(user), recoveryKey };
  }

  @Public()
  @UseGuards(ThrottlerGuard)
  @Post('login')
  @HttpCode(200)
  @ApiOkResponse({ type: UserProfileDto, description: 'Signed in' })
  @ApiUnauthorizedResponse({ description: 'Invalid email or password' })
  @ApiTooManyRequestsResponse({ description: 'Too many attempts' })
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<UserProfileDto> {
    try {
      return UserProfileDto.from(await this.auth.login(dto));
    } catch (error) {
      // A refused login must never replace the cookie of the session this browser holds, even
      // when the refusal came after a session had been created (it was deleted again).
      response.removeHeader('Set-Cookie');
      throw error;
    }
  }

  @Public()
  @Post('reset-password')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({
    type: RecoveryKeyDto,
    description:
      'Password changed and every session ended. The response carries the NEW recovery key, shown once; nobody is signed in',
  })
  @ApiBadRequestResponse({ description: 'Malformed key or weak password' })
  @ApiUnauthorizedResponse({
    description:
      'Invalid email or recovery key (one answer for every reason; nothing was changed)',
  })
  @ApiTooManyRequestsResponse({ description: 'Too many attempts' })
  async resetPassword(
    @Body() dto: ResetPasswordDto,
    @Ip() address: string,
  ): Promise<RecoveryKeyDto> {
    return { recoveryKey: await this.security.resetPassword(dto, address) };
  }

  @Can.Anyone()
  @Post('logout')
  @HttpCode(204)
  @ApiNoContentResponse({ description: 'Signed out' })
  @ApiUnauthorizedResponse({ description: 'Not signed in' })
  logout(): Promise<void> {
    return this.auth.logout();
  }
}
