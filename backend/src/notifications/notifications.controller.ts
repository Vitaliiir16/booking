import {
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { ApiNotFoundResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import {
  MarkedReadDto,
  NotificationDto,
  NotificationQueryDto,
  UnreadCountDto,
} from './dto/notification.dto.js';
import { NotificationsService } from './notifications.service.js';

/** Every route sees only the signed-in user's own notifications. */
@ApiTags('notifications')
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notifications: NotificationsService) {}

  @Can.Anyone()
  @Get()
  @ApiOkResponse({
    type: [NotificationDto],
    description:
      'Own notifications, newest first, 200 per page (offset query); unread=true keeps the unread ones',
  })
  async list(
    @CurrentUser('id') userId: string,
    @Query() query: NotificationQueryDto,
  ): Promise<NotificationDto[]> {
    const rows = await this.notifications.listMine(userId, {
      unreadOnly: query.unread ?? false,
      offset: query.offset ?? 0,
    });
    return rows.map((row) => NotificationDto.from(row));
  }

  @Can.Anyone()
  @Get('unread-count')
  @ApiOkResponse({ type: UnreadCountDto })
  async unreadCount(
    @CurrentUser('id') userId: string,
  ): Promise<UnreadCountDto> {
    return { count: await this.notifications.countUnread(userId) };
  }

  @Can.Anyone()
  @Post('read-all')
  @HttpCode(200)
  @ApiOkResponse({ type: MarkedReadDto })
  async readAll(@CurrentUser('id') userId: string): Promise<MarkedReadDto> {
    return { updated: await this.notifications.markAllRead(userId) };
  }

  @Can.Anyone()
  @Patch(':id/read')
  @ApiOkResponse({
    type: NotificationDto,
    description: 'Repeating the call keeps the first read time',
  })
  @ApiNotFoundResponse({ description: 'No such notification of this user' })
  async read(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<NotificationDto> {
    return NotificationDto.from(await this.notifications.markRead(userId, id));
  }
}
