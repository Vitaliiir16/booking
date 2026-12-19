import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  NotFoundException,
  Patch,
  Put,
  Res,
  UnsupportedMediaTypeException,
} from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import {
  ApiBody,
  ApiConflictResponse,
  ApiConsumes,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiPayloadTooLargeResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Response } from 'express';
import { AVATAR_MIME_TYPES, detectAvatarMime } from './avatar.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';
import { UserProfileDto } from './dto/user-profile.dto.js';
import type { User } from './user.entity.js';
import { UsersService } from './users.service.js';

@ApiTags('users')
@Controller('users/me')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Can.Anyone()
  @Get()
  @ApiOkResponse({ type: UserProfileDto })
  me(@CurrentUser() user: User): UserProfileDto {
    return UserProfileDto.from(user);
  }

  @Can.Anyone()
  @Patch()
  @ApiOkResponse({ type: UserProfileDto })
  @ApiConflictResponse({ description: 'Email is already registered' })
  async update(
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateProfileDto,
  ): Promise<UserProfileDto> {
    return UserProfileDto.from(await this.users.updateProfile(userId, dto));
  }

  @Can.Anyone()
  @Put('avatar')
  @HttpCode(204)
  @ApiConsumes(...AVATAR_MIME_TYPES)
  @ApiBody({
    schema: { type: 'string', format: 'binary' },
    description: 'PNG, JPEG or WebP image up to 1 MB',
  })
  @ApiNoContentResponse({ description: 'Photo saved' })
  @ApiPayloadTooLargeResponse({ description: 'Image is larger than 1 MB' })
  async uploadAvatar(
    @CurrentUser('id') userId: string,
    @Body() body: unknown,
  ): Promise<void> {
    if (!Buffer.isBuffer(body)) {
      throw new UnsupportedMediaTypeException(
        'Photo must be a PNG, JPEG or WebP image',
      );
    }
    const mime = detectAvatarMime(body);
    if (!mime)
      throw new BadRequestException(
        'File content is not a PNG, JPEG or WebP image',
      );
    await this.users.setAvatar(userId, body, mime);
  }

  @Can.Anyone()
  @Get('avatar')
  @ApiOkResponse({
    description: 'The profile photo',
    content: { 'image/*': { schema: { type: 'string', format: 'binary' } } },
  })
  @ApiNotFoundResponse({ description: 'No photo uploaded' })
  async avatar(
    @CurrentUser('id') userId: string,
    @Res() res: Response,
  ): Promise<void> {
    const user = await this.users.getAvatar(userId);
    if (!user?.avatar || !user.avatarMime)
      throw new NotFoundException('No photo uploaded');
    res
      .type(user.avatarMime)
      .set({
        'Cache-Control': 'private, no-cache',
        'X-Content-Type-Options': 'nosniff',
      })
      .send(user.avatar);
  }
}
