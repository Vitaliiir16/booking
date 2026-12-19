import type { Sport } from '../../common/sport.js';
import type { Section } from '../../catalog/section.entity.js';
import type { Promotion } from '../promotion.entity.js';

export class OfferPromotionDto {
  id: string;
  title: string;
  description: string;
  /** Null = for every customer. */
  sport: Sport | null;
  startsAt: Date;
  endsAt: Date;

  static from(promotion: Promotion): OfferPromotionDto {
    return {
      id: promotion.id,
      title: promotion.title,
      description: promotion.description,
      sport: promotion.sport,
      startsAt: promotion.startsAt,
      endsAt: promotion.endsAt,
    };
  }
}

export class OfferSectionDto {
  id: string;
  name: string;
  description: string;
  sport: Sport;
  hallName: string;
  centerName: string;
  trainerName: string;
  announcedAt: Date;

  static from(section: Section, announcedAt: Date): OfferSectionDto {
    return {
      id: section.id,
      name: section.name,
      description: section.description,
      sport: section.sport,
      hallName: section.hall.name,
      centerName: section.hall.center.name,
      trainerName: section.trainer.name,
      announcedAt,
    };
  }
}

export class OffersDto {
  /** The customer's preferred sports, which decide what is listed. */
  preferredSports: Sport[];
  /** Running, announced promotions for these sports, and those meant for everyone. */
  promotions: OfferPromotionDto[];
  /** Recently announced, bookable sections of these sports. */
  sections: OfferSectionDto[];
}
