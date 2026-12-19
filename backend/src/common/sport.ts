export const SPORTS = [
  'FOOTBALL',
  'BASKETBALL',
  'TENNIS',
  'YOGA',
  'FITNESS',
  'SWIMMING',
] as const;

export type Sport = (typeof SPORTS)[number];

export const sportLabel = (sport: Sport): string =>
  sport.charAt(0) + sport.slice(1).toLowerCase();
