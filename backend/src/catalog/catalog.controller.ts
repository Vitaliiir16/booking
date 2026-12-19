import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { SlotBookingsService } from '../bookings/slot-bookings.service.js';
import { ApiNotFoundResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { CatalogQueryService } from './catalog-query.service.js';
import { toSlotDtos } from './slot-dtos.js';
import {
  HallQueryDto,
  SectionQueryDto,
  SlotQueryDto,
  TrainerQueryDto,
} from './dto/catalog-queries.dto.js';
import {
  CenterDto,
  HallDto,
  SectionDto,
  SlotDto,
  TrainerDetailDto,
  TrainerDto,
} from './dto/catalog-responses.dto.js';

@Public()
@ApiTags('catalog')
@Controller()
export class CatalogController {
  constructor(
    private readonly catalog: CatalogQueryService,
    private readonly bookings: SlotBookingsService,
  ) {}

  @Get('centers')
  @ApiOkResponse({ type: [CenterDto] })
  async centers(): Promise<CenterDto[]> {
    return (await this.catalog.listCenters()).map((c) => CenterDto.from(c));
  }

  @Get('centers/:id')
  @ApiOkResponse({ type: CenterDto })
  @ApiNotFoundResponse({ description: 'Centre not found or inactive' })
  async center(@Param('id', ParseUUIDPipe) id: string): Promise<CenterDto> {
    return CenterDto.from(await this.catalog.getCenter(id));
  }

  @Get('halls')
  @ApiOkResponse({ type: [HallDto] })
  async halls(@Query() query: HallQueryDto): Promise<HallDto[]> {
    return (await this.catalog.listHalls(query)).map((h) => HallDto.from(h));
  }

  @Get('halls/:id')
  @ApiOkResponse({ type: HallDto })
  @ApiNotFoundResponse({ description: 'Hall not found or inactive' })
  async hall(@Param('id', ParseUUIDPipe) id: string): Promise<HallDto> {
    return HallDto.from(await this.catalog.getHall(id));
  }

  @Get('trainers')
  @ApiOkResponse({ type: [TrainerDto] })
  async trainers(@Query() query: TrainerQueryDto): Promise<TrainerDto[]> {
    return (await this.catalog.listTrainers(query)).map((t) =>
      TrainerDto.from(t),
    );
  }

  @Get('trainers/:id')
  @ApiOkResponse({ type: TrainerDetailDto })
  @ApiNotFoundResponse({ description: 'Trainer not found or inactive' })
  async trainer(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<TrainerDetailDto> {
    const { trainer, sections } = await this.catalog.getTrainer(id);
    return TrainerDetailDto.fromParts(trainer, sections);
  }

  @Get('sections')
  @ApiOkResponse({ type: [SectionDto] })
  async sections(@Query() query: SectionQueryDto): Promise<SectionDto[]> {
    return (await this.catalog.listSections(query)).map((s) =>
      SectionDto.from(s),
    );
  }

  @Get('sections/:id')
  @ApiOkResponse({ type: SectionDto })
  @ApiNotFoundResponse({ description: 'Section not found or inactive' })
  async section(@Param('id', ParseUUIDPipe) id: string): Promise<SectionDto> {
    return SectionDto.from(await this.catalog.getSection(id));
  }

  @Get('slots')
  @ApiOkResponse({
    type: [SlotDto],
    description:
      'Upcoming active slots, soonest first, 200 per page (offset query)',
  })
  async slots(@Query() query: SlotQueryDto): Promise<SlotDto[]> {
    return toSlotDtos(await this.catalog.listSlots(query), this.bookings);
  }
}
