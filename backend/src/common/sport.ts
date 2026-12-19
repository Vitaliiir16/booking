export const SPORTS = [
  'FOOTBALL',
  'BASKETBALL',
  'TENNIS',
  'YOGA',
  'FITNESS',
  'SWIMMING',
] as const;

export type Sport = (typeof SPORTS)[number];
