import type { Sport } from '../../common/sport.js';
import type { AgeCategory, SectionLevel } from '../catalog-enums.js';
import type { Hall } from '../hall.entity.js';
import type { ScheduleSlot } from '../schedule-slot.entity.js';
import type { Section } from '../section.entity.js';
import type { SportsCenter } from '../sports-center.entity.js';
import type { Trainer } from '../trainer.entity.js';

export class CenterHallDto {
  id: string;
  name: string;
  sport: Sport;
  active: boolean;
}

export class CenterDto {
  id: string;
  name: string;
  address: string;
  active: boolean;
  halls: CenterHallDto[];

  static from(center: SportsCenter): CenterDto {
    return {
      id: center.id,
      name: center.name,
      address: center.address,
      active: center.active,
      halls: [...(center.halls ?? [])]
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((hall) => ({
          id: hall.id,
          name: hall.name,
          sport: hall.sport,
          active: hall.active,
        })),
    };
  }
}

export class HallDto {
  id: string;
  name: string;
  sport: Sport;
  active: boolean;
  centerId: string;
  centerName: string;
  centerAddress: string;

  static from(hall: Hall): HallDto {
    return {
      id: hall.id,
      name: hall.name,
      sport: hall.sport,
      active: hall.active,
      centerId: hall.centerId,
      centerName: hall.center.name,
      centerAddress: hall.center.address,
    };
  }
}

export class TrainerDto {
  id: string;
  name: string;
  bio: string;
  sports: Sport[];
  active: boolean;

  static from(trainer: Trainer): TrainerDto {
    return {
      id: trainer.id,
      name: trainer.name,
      bio: trainer.bio,
      sports: trainer.sports,
      active: trainer.active,
    };
  }
}

export class SectionDto {
  id: string;
  name: string;
  description: string;
  sport: Sport;
  level: SectionLevel;
  ageCategory: AgeCategory;
  active: boolean;
  /** When the section was announced to customers (a one-time notice, not a visibility switch); null if it was not. */
  publishedAt: Date | null;
  hallId: string;
  hallName: string;
  centerId: string;
  centerName: string;
  trainerId: string;
  trainerName: string;

  static from(section: Section): SectionDto {
    return {
      id: section.id,
      name: section.name,
      description: section.description,
      sport: section.sport,
      level: section.level,
      ageCategory: section.ageCategory,
      active: section.active,
      publishedAt: section.publishedAt,
      hallId: section.hallId,
      hallName: section.hall.name,
      centerId: section.hall.centerId,
      centerName: section.hall.center.name,
      trainerId: section.trainerId,
      trainerName: section.trainer.name,
    };
  }
}

export class TrainerDetailDto extends TrainerDto {
  sections: SectionDto[];

  static fromParts(trainer: Trainer, sections: Section[]): TrainerDetailDto {
    return {
      id: trainer.id,
      name: trainer.name,
      bio: trainer.bio,
      sports: trainer.sports,
      active: trainer.active,
      sections: sections.map((section) => SectionDto.from(section)),
    };
  }
}

export class SlotDto {
  id: string;
  startsAt: Date;
  endsAt: Date;
  capacity: number;
  /** Places not taken by confirmed bookings; pending bookings do not hold a place. */
  freePlaces: number;
  /** Price in kopiykas (UAH). */
  priceMinor: number;
  active: boolean;
  hallId: string;
  hallName: string;
  centerName: string;
  sectionId: string | null;
  sectionName: string | null;
  sport: Sport;
  trainerId: string | null;
  trainerName: string | null;

  static from(slot: ScheduleSlot, freePlaces: number): SlotDto {
    return {
      id: slot.id,
      startsAt: slot.startsAt,
      endsAt: slot.endsAt,
      capacity: slot.capacity,
      freePlaces,
      priceMinor: slot.priceMinor,
      active: slot.active,
      hallId: slot.hallId,
      hallName: slot.hall.name,
      centerName: slot.hall.center.name,
      sectionId: slot.sectionId,
      sectionName: slot.section?.name ?? null,
      sport: slot.hall.sport,
      trainerId: slot.trainerId,
      trainerName: slot.trainer?.name ?? null,
    };
  }
}
