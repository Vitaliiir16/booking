export const SPORTS = [
  { value: 'FOOTBALL', label: 'Football' },
  { value: 'BASKETBALL', label: 'Basketball' },
  { value: 'TENNIS', label: 'Tennis' },
  { value: 'YOGA', label: 'Yoga' },
  { value: 'FITNESS', label: 'Fitness' },
  { value: 'SWIMMING', label: 'Swimming' },
] as const;

export type Sport = (typeof SPORTS)[number]['value'];
