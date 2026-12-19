import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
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
import { SlotBookingsService } from '../bookings/slot-bookings.service.js';
import { CentersService } from './centers.service.js';
import { CreateCenterDto, UpdateCenterDto } from './dto/admin-center.dto.js';
import { CreateHallDto, UpdateHallDto } from './dto/admin-hall.dto.js';
import { CreateSectionDto, UpdateSectionDto } from './dto/admin-section.dto.js';
import { CreateSlotDto, UpdateSlotDto } from './dto/admin-slot.dto.js';
import { CreateTrainerDto, UpdateTrainerDto } from './dto/admin-trainer.dto.js';
import { SlotQueryDto } from './dto/catalog-queries.dto.js';
import {
  CenterDto,
  HallDto,
  SectionDto,
  SlotDto,
  TrainerDto,
} from './dto/catalog-responses.dto.js';
import { HallsService } from './halls.service.js';
import { SectionsService } from './sections.service.js';
import { toSlotDto, toSlotDtos } from './slot-dtos.js';
import { SlotsService } from './slots.service.js';
import { TrainersService } from './trainers.service.js';

@ApiTags('admin')
@ApiForbiddenResponse({ description: 'Administrator role required' })
@Controller('admin/centers')
export class AdminCentersController {
  constructor(private readonly centers: CentersService) {}

  @Can(AdminPolicy, 'manage')
  @Get()
  @ApiOkResponse({ type: [CenterDto], description: 'Includes inactive' })
  async list(): Promise<CenterDto[]> {
    return (await this.centers.list()).map((c) => CenterDto.from(c));
  }

  @Can(AdminPolicy, 'manage')
  @Post()
  @ApiCreatedResponse({ type: CenterDto })
  @ApiConflictResponse({ description: 'Name already used' })
  async create(@Body() dto: CreateCenterDto): Promise<CenterDto> {
    return CenterDto.from(await this.centers.create(dto));
  }

  @Can(AdminPolicy, 'manage')
  @Patch(':id')
  @ApiOkResponse({ type: CenterDto, description: 'active=false deactivates' })
  @ApiNotFoundResponse({ description: 'Centre not found' })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCenterDto,
  ): Promise<CenterDto> {
    return CenterDto.from(await this.centers.update(id, dto));
  }
}

@ApiTags('admin')
@ApiForbiddenResponse({ description: 'Administrator role required' })
@Controller('admin/halls')
export class AdminHallsController {
  constructor(private readonly halls: HallsService) {}

  @Can(AdminPolicy, 'manage')
  @Get()
  @ApiOkResponse({ type: [HallDto], description: 'Includes inactive' })
  async list(): Promise<HallDto[]> {
    return (await this.halls.list()).map((h) => HallDto.from(h));
  }

  @Can(AdminPolicy, 'manage')
  @Post()
  @ApiCreatedResponse({ type: HallDto })
  @ApiBadRequestResponse({ description: 'The centre is inactive' })
  @ApiNotFoundResponse({ description: 'Centre not found' })
  @ApiConflictResponse({ description: 'Name already used in the centre' })
  async create(@Body() dto: CreateHallDto): Promise<HallDto> {
    return HallDto.from(await this.halls.create(dto));
  }

  @Can(AdminPolicy, 'manage')
  @Patch(':id')
  @ApiOkResponse({ type: HallDto, description: 'active=false deactivates' })
  @ApiNotFoundResponse({ description: 'Hall not found' })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateHallDto,
  ): Promise<HallDto> {
    return HallDto.from(await this.halls.update(id, dto));
  }
}

@ApiTags('admin')
@ApiForbiddenResponse({ description: 'Administrator role required' })
@Controller('admin/trainers')
export class AdminTrainersController {
  constructor(private readonly trainers: TrainersService) {}

  @Can(AdminPolicy, 'manage')
  @Get()
  @ApiOkResponse({ type: [TrainerDto], description: 'Includes inactive' })
  async list(): Promise<TrainerDto[]> {
    return (await this.trainers.list()).map((t) => TrainerDto.from(t));
  }

  @Can(AdminPolicy, 'manage')
  @Post()
  @ApiCreatedResponse({ type: TrainerDto })
  @ApiConflictResponse({ description: 'Name already used' })
  async create(@Body() dto: CreateTrainerDto): Promise<TrainerDto> {
    return TrainerDto.from(await this.trainers.create(dto));
  }

  @Can(AdminPolicy, 'manage')
  @Patch(':id')
  @ApiOkResponse({ type: TrainerDto, description: 'active=false deactivates' })
  @ApiNotFoundResponse({ description: 'Trainer not found' })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateTrainerDto,
  ): Promise<TrainerDto> {
    return TrainerDto.from(await this.trainers.update(id, dto));
  }
}

@ApiTags('admin')
@ApiForbiddenResponse({ description: 'Administrator role required' })
@Controller('admin/sections')
export class AdminSectionsController {
  constructor(private readonly sections: SectionsService) {}

  @Can(AdminPolicy, 'manage')
  @Get()
  @ApiOkResponse({ type: [SectionDto], description: 'Includes inactive' })
  async list(): Promise<SectionDto[]> {
    return (await this.sections.list()).map((s) => SectionDto.from(s));
  }

  @Can(AdminPolicy, 'manage')
  @Post()
  @ApiCreatedResponse({ type: SectionDto })
  @ApiBadRequestResponse({
    description:
      'Sport differs from the hall, the trainer does not coach it, or the hall, centre or trainer is inactive',
  })
  @ApiNotFoundResponse({ description: 'Hall or trainer not found' })
  @ApiConflictResponse({ description: 'Name already used in the hall' })
  async create(@Body() dto: CreateSectionDto): Promise<SectionDto> {
    return SectionDto.from(await this.sections.create(dto));
  }

  @Can(AdminPolicy, 'manage')
  @Patch(':id')
  @ApiOkResponse({ type: SectionDto, description: 'active=false deactivates' })
  @ApiNotFoundResponse({ description: 'Section not found' })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateSectionDto,
  ): Promise<SectionDto> {
    return SectionDto.from(await this.sections.update(id, dto));
  }

  @Can(AdminPolicy, 'manage')
  @Post(':id/publish')
  @HttpCode(200)
  @ApiOkResponse({
    type: SectionDto,
    description:
      'Announces the section once: customers who prefer its sport get a notification and it is listed under Offers. This does not change its visibility in the catalogue (only active does)',
  })
  @ApiNotFoundResponse({ description: 'Section not found' })
  @ApiConflictResponse({
    description: 'Already announced, or the section is not active',
  })
  async publish(@Param('id', ParseUUIDPipe) id: string): Promise<SectionDto> {
    return SectionDto.from(await this.sections.publish(id));
  }
}

@ApiTags('admin')
@ApiForbiddenResponse({ description: 'Administrator role required' })
@Controller('admin/slots')
export class AdminSlotsController {
  constructor(
    private readonly slots: SlotsService,
    private readonly bookings: SlotBookingsService,
  ) {}

  @Can(AdminPolicy, 'manage')
  @Get()
  @ApiOkResponse({
    type: [SlotDto],
    description:
      'Upcoming slots including inactive ones, 200 per page (offset query)',
  })
  async list(@Query() query: SlotQueryDto): Promise<SlotDto[]> {
    return toSlotDtos(await this.slots.list(query), this.bookings);
  }

  @Can(AdminPolicy, 'manage')
  @Post()
  @ApiCreatedResponse({ type: SlotDto })
  @ApiBadRequestResponse({
    description:
      'Invalid times (past, over 24 hours), capacity, or an inactive hall, centre, section or trainer',
  })
  @ApiConflictResponse({
    description: 'Overlaps an active slot of the same hall or trainer',
  })
  async create(@Body() dto: CreateSlotDto): Promise<SlotDto> {
    return toSlotDto(await this.slots.create(dto), this.bookings);
  }

  @Can(AdminPolicy, 'manage')
  @Patch(':id')
  @ApiOkResponse({ type: SlotDto, description: 'active=false deactivates' })
  @ApiNotFoundResponse({ description: 'Slot not found' })
  @ApiConflictResponse({
    description:
      'Reactivating would create an overlap; deactivating or lowering the capacity would break confirmed bookings',
  })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateSlotDto,
  ): Promise<SlotDto> {
    return toSlotDto(await this.slots.update(id, dto), this.bookings);
  }
}
