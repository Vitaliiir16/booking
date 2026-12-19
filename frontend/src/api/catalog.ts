import { useQuery } from '@tanstack/react-query';
import type { AgeCategory, Level } from '../lib/format';
import type { Sport } from '../lib/sports';
import { apiGet } from './client';

export interface CenterHall {
  id: string;
  name: string;
  sport: Sport;
  active: boolean;
}

export interface Center {
  id: string;
  name: string;
  address: string;
  active: boolean;
  halls: CenterHall[];
}

export interface Hall {
  id: string;
  name: string;
  sport: Sport;
  active: boolean;
  centerId: string;
  centerName: string;
  centerAddress: string;
}

export interface Trainer {
  id: string;
  name: string;
  bio: string;
  sports: Sport[];
  active: boolean;
}

export interface Section {
  id: string;
  name: string;
  description: string;
  sport: Sport;
  level: Level;
  ageCategory: AgeCategory;
  active: boolean;
  /** When the section was announced to customers; null if it was not. */
  publishedAt: string | null;
  hallId: string;
  hallName: string;
  centerId: string;
  centerName: string;
  trainerId: string;
  trainerName: string;
}

export interface TrainerDetail extends Trainer {
  sections: Section[];
}

export interface Slot {
  id: string;
  startsAt: string;
  endsAt: string;
  capacity: number;
  /** Places not taken by confirmed bookings. */
  freePlaces: number;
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
}

/** The API returns slots in pages of this size. */
export const SLOT_PAGE_SIZE = 200;

export type SlotFilters = Partial<
  Record<'hallId' | 'sectionId' | 'date' | 'offset', string | undefined>
>;

export function withQuery(path: string, params: Record<string, string | undefined> = {}): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value) search.set(key, value);
  }
  const text = search.toString();
  return text ? `${path}?${text}` : path;
}

const list = <T>(name: string, path: string, params?: Record<string, string | undefined>) => ({
  queryKey: ['catalog', name, params ?? {}],
  queryFn: () => apiGet<T>(withQuery(path, params)),
});

const one = <T>(name: string, path: string, id: string) => ({
  queryKey: ['catalog', name, id],
  queryFn: () => apiGet<T>(`${path}/${id}`),
});

export const useCenters = () => useQuery(list<Center[]>('centers', '/centers'));
export const useCenter = (id: string) => useQuery(one<Center>('center', '/centers', id));

export const useHalls = (filters: { sport?: string }) =>
  useQuery(list<Hall[]>('halls', '/halls', filters));
export const useHall = (id: string) => useQuery(one<Hall>('hall', '/halls', id));

export const useTrainers = () => useQuery(list<Trainer[]>('trainers', '/trainers'));
export const useTrainer = (id: string) =>
  useQuery(one<TrainerDetail>('trainer', '/trainers', id));

export const useSections = (filters: {
  sport?: string;
  level?: string;
  ageCategory?: string;
  centerId?: string;
}) => useQuery(list<Section[]>('sections', '/sections', filters));
export const useSection = (id: string) => useQuery(one<Section>('section', '/sections', id));

export const useSlots = (filters: SlotFilters) =>
  useQuery(list<Slot[]>('slots', '/slots', filters));
