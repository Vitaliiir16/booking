const KYIV = 'Europe/Kyiv';

export const LEVELS = [
  { value: 'BEGINNER', label: 'Beginner' },
  { value: 'INTERMEDIATE', label: 'Intermediate' },
  { value: 'ADVANCED', label: 'Advanced' },
] as const;

export const AGE_CATEGORIES = [
  { value: 'KIDS', label: 'Kids' },
  { value: 'TEENS', label: 'Teens' },
  { value: 'ADULTS', label: 'Adults' },
  { value: 'SENIORS', label: 'Seniors' },
] as const;

export type Level = (typeof LEVELS)[number]['value'];
export type AgeCategory = (typeof AGE_CATEGORIES)[number]['value'];

export const labelOf = (options: readonly { value: string; label: string }[], value: string) =>
  options.find((option) => option.value === value)?.label ?? value;

const money = new Intl.NumberFormat('en', { style: 'currency', currency: 'UAH' });

/** Prices travel as integer kopiykas. */
export function formatPrice(minor: number): string {
  return minor === 0 ? 'Free' : money.format(minor / 100);
}

/** Converts what an admin types in a price field (UAH) to kopiykas. */
export function toMinor(uah: string): number {
  return Math.round(Number(uah) * 100);
}

const dayFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: KYIV,
  weekday: 'short',
  day: 'numeric',
  month: 'short',
});
const timeFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: KYIV,
  hour: '2-digit',
  minute: '2-digit',
});

const dateTimeFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: KYIV,
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

export const formatDateTime = (iso: string) => dateTimeFormat.format(new Date(iso));
export const formatDay = (iso: string) => dayFormat.format(new Date(iso));
export const formatTimeRange = (startsAt: string, endsAt: string) =>
  `${timeFormat.format(new Date(startsAt))}–${timeFormat.format(new Date(endsAt))}`;

/** A slot named so that two slots at the same time can be told apart: "Morning Yoga, Mon 21 Dec, 08:00–09:00, Yoga studio". */
export function describeSlot(slot: { startsAt: string; endsAt: string; sectionName: string | null; hallName: string }): string {
  const what = slot.sectionName ?? 'Whole hall rental';
  return `${what}, ${formatDay(slot.startsAt)}, ${formatTimeRange(slot.startsAt, slot.endsAt)}, ${slot.hallName}`;
}

function kyivOffsetMinutes(utcMillis: number): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: KYIV,
    timeZoneName: 'longOffset',
  }).formatToParts(new Date(utcMillis));
  const name = parts.find((part) => part.type === 'timeZoneName')?.value ?? 'GMT';
  const match = /GMT([+-])(\d{2}):(\d{2})/.exec(name);
  if (!match) return 0;
  const minutes = Number(match[2]) * 60 + Number(match[3]);
  return match[1] === '-' ? -minutes : minutes;
}

/** Reads a datetime-local value ("2026-12-21T18:00") as Europe/Kyiv wall time. */
export function kyivLocalToIso(local: string): string {
  const [date = '', time = '00:00'] = local.split('T');
  const [year = 0, month = 1, day = 1] = date.split('-').map(Number);
  const [hour = 0, minute = 0] = time.split(':').map(Number);
  const wallAsUtc = Date.UTC(year, month - 1, day, hour, minute);
  const firstGuess = wallAsUtc - kyivOffsetMinutes(wallAsUtc) * 60_000;
  return new Date(wallAsUtc - kyivOffsetMinutes(firstGuess) * 60_000).toISOString();
}

const kyivLocalFormat = new Intl.DateTimeFormat('sv-SE', {
  timeZone: KYIV,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
});

/** The reverse of kyivLocalToIso: a datetime-local value ("2026-12-21T18:00") in Europe/Kyiv. */
export const isoToKyivLocal = (iso: string): string => kyivLocalFormat.format(new Date(iso)).replace(' ', 'T');
