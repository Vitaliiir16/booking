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
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import { AdminPolicy } from '../auth/admin.policy.js';
import { CatalogQueryService } from '../catalog/catalog-query.service.js';
import { UsersService } from '../users/users.service.js';
import {
  OfferPromotionDto,
  OfferSectionDto,
  OffersDto,
} from './dto/offers.dto.js';
import {
  CreatePromotionDto,
  PromotionDto,
  UpdatePromotionDto,
} from './dto/promotion.dto.js';
import { PromotionsService } from './promotions.service.js';

/** "New" sections are the ones announced within this many days. */
const NEW_SECTION_DAYS = 30;
const OFFER_SECTIONS_LIMIT = 50;
const DAY_MS = 86_400_000;

/** Personal offers: what matches the signed-in customer's preferred sports. */
@ApiTags('offers')
@Controller('offers')
export class OffersController {
  constructor(
    private readonly promotions: PromotionsService,
    private readonly catalog: CatalogQueryService,
    private readonly users: UsersService,
  ) {}

  @Can.Anyone()
  @Get()
  @ApiOkResponse({
    type: OffersDto,
    description:
      'Running promotions for the preferred sports (and for everyone) and sections announced in the last 30 days',
  })
  async offers(@CurrentUser('id') userId: string): Promise<OffersDto> {
    const user = await this.users.findById(userId);
    const sports = user?.preferredSports ?? [];
    const now = new Date();
    const [promotions, sections] = await Promise.all([
      this.promotions.listOffers(sports, now),
      this.catalog.listAnnouncedSections(
        sports,
        new Date(now.getTime() - NEW_SECTION_DAYS * DAY_MS),
        OFFER_SECTIONS_LIMIT,
      ),
    ]);
    return {
      preferredSports: sports,
      promotions: promotions.map((p) => OfferPromotionDto.from(p)),
      sections: sections.map((s) =>
        OfferSectionDto.from(s, s.publishedAt ?? now),
      ),
    };
  }
}

@ApiTags('admin')
@ApiForbiddenResponse({ description: 'Administrator role required' })
@Controller('admin/promotions')
export class AdminPromotionsController {
  constructor(private readonly promotions: PromotionsService) {}

  @Can(AdminPolicy, 'manage')
  @Get()
  @ApiOkResponse({
    type: [PromotionDto],
    description: 'Every promotion: drafts, inactive and ended ones too',
  })
  async list(): Promise<PromotionDto[]> {
    return (await this.promotions.listAll()).map((p) => PromotionDto.from(p));
  }

  @Can(AdminPolicy, 'manage')
  @Post()
  @ApiCreatedResponse({
    type: PromotionDto,
    description: 'A draft: customers see it only after it is published',
  })
  @ApiBadRequestResponse({ description: 'Invalid body or the period is empty' })
  async create(@Body() dto: CreatePromotionDto): Promise<PromotionDto> {
    return PromotionDto.from(await this.promotions.create(dto));
  }

  @Can(AdminPolicy, 'manage')
  @Patch(':id')
  @ApiOkResponse({
    type: PromotionDto,
    description:
      'Edits text and dates; active=false hides the promotion, active=true shows it again',
  })
  @ApiNotFoundResponse({ description: 'Promotion not found' })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdatePromotionDto,
  ): Promise<PromotionDto> {
    return PromotionDto.from(await this.promotions.update(id, dto));
  }

  @Can(AdminPolicy, 'manage')
  @Post(':id/publish')
  @HttpCode(200)
  @ApiOkResponse({
    type: PromotionDto,
    description:
      'Announces the promotion: matching customers get a notification',
  })
  @ApiNotFoundResponse({ description: 'Promotion not found' })
  @ApiConflictResponse({
    description: 'Already announced, inactive or already ended',
  })
  async publish(@Param('id', ParseUUIDPipe) id: string): Promise<PromotionDto> {
    return PromotionDto.from(await this.promotions.publish(id));
  }
}
