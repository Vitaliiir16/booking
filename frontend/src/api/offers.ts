import { useQuery } from '@tanstack/react-query';
import type { Sport } from '../lib/sports';
import { apiGet } from './client';

export interface OfferPromotion {
  id: string;
  title: string;
  description: string;
  /** Null = for every customer. */
  sport: Sport | null;
  startsAt: string;
  endsAt: string;
}

export interface OfferSection {
  id: string;
  name: string;
  description: string;
  sport: Sport;
  hallName: string;
  centerName: string;
  trainerName: string;
  announcedAt: string;
}

export interface Offers {
  preferredSports: Sport[];
  promotions: OfferPromotion[];
  sections: OfferSection[];
}

export interface Promotion {
  id: string;
  title: string;
  description: string;
  sport: Sport | null;
  startsAt: string;
  endsAt: string;
  active: boolean;
  /** Null while the promotion is a draft. */
  publishedAt: string | null;
}

export const useOffers = () => useQuery({ queryKey: ['offers'], queryFn: () => apiGet<Offers>('/offers') });
