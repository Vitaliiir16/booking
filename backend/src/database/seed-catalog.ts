import type { DataSource } from 'typeorm';
import type { Sport } from '../common/sport.js';
import type { AgeCategory, SectionLevel } from '../catalog/catalog-enums.js';

const SEED_DAYS = 14;
const HRYVNIA = 100;

interface CenterSeed {
  name: string;
  address: string;
  halls: { name: string; sport: Sport }[];
}

interface TrainerSeed {
  name: string;
  bio: string;
  sports: Sport[];
}

interface SectionSeed {
  hall: string;
  trainer: string;
  name: string;
  description: string;
  sport: Sport;
  level: SectionLevel;
  ageCategory: AgeCategory;
  /** ISO weekdays, 1 = Monday. Times are local Europe/Kyiv. */
  weekdays: number[];
  start: string;
  minutes: number;
  capacity: number;
  price: number;
}

interface RentalSeed {
  hall: string;
  start: string;
  minutes: number;
  price: number;
}

const CENTERS: CenterSeed[] = [
  {
    name: 'Olimp Sports Centre',
    address: '12 Sportyvna St, Kyiv',
    halls: [
      { name: 'Main pitch', sport: 'FOOTBALL' },
      { name: 'Yoga studio', sport: 'YOGA' },
      { name: 'Fitness room', sport: 'FITNESS' },
    ],
  },
  {
    name: 'Dnipro Arena',
    address: '5 Naberezhna St, Lviv',
    halls: [
      { name: 'Basketball court', sport: 'BASKETBALL' },
      { name: 'Tennis court 1', sport: 'TENNIS' },
    ],
  },
  {
    name: 'Black Sea Aquatic Club',
    address: '27 Morska St, Odesa',
    halls: [{ name: 'Pool 25 m', sport: 'SWIMMING' }],
  },
];

const TRAINERS: TrainerSeed[] = [
  {
    name: 'Olena Kovalenko',
    bio: 'Yoga instructor with ten years of group practice. Also leads gentle fitness classes.',
    sports: ['YOGA', 'FITNESS'],
  },
  {
    name: 'Andrii Melnyk',
    bio: 'Former semi-professional footballer who coaches football and youth basketball.',
    sports: ['FOOTBALL', 'BASKETBALL'],
  },
  {
    name: 'Iryna Shevchenko',
    bio: 'Swimming coach for children and adults, focused on technique and breathing.',
    sports: ['SWIMMING'],
  },
  {
    name: 'Taras Bondar',
    bio: 'Tennis coach and circuit training instructor.',
    sports: ['TENNIS', 'FITNESS'],
  },
];

// Times are chosen so no hall and no trainer has two slots at the same time.
const SECTIONS: SectionSeed[] = [
  {
    hall: 'Yoga studio',
    trainer: 'Olena Kovalenko',
    name: 'Morning Yoga',
    description: 'Slow flow for waking up the body. No experience needed.',
    sport: 'YOGA',
    level: 'BEGINNER',
    ageCategory: 'ADULTS',
    weekdays: [1, 3, 5],
    start: '08:00',
    minutes: 60,
    capacity: 12,
    price: 250 * HRYVNIA,
  },
  {
    hall: 'Yoga studio',
    trainer: 'Olena Kovalenko',
    name: 'Power Yoga',
    description: 'Dynamic sequences with long holds for experienced students.',
    sport: 'YOGA',
    level: 'ADVANCED',
    ageCategory: 'ADULTS',
    weekdays: [2, 4],
    start: '19:00',
    minutes: 60,
    capacity: 10,
    price: 300 * HRYVNIA,
  },
  {
    hall: 'Fitness room',
    trainer: 'Olena Kovalenko',
    name: 'Senior Fitness',
    description: 'Low-impact strength and balance work in a small group.',
    sport: 'FITNESS',
    level: 'BEGINNER',
    ageCategory: 'SENIORS',
    weekdays: [1, 3],
    start: '11:00',
    minutes: 60,
    capacity: 10,
    price: 150 * HRYVNIA,
  },
  {
    hall: 'Fitness room',
    trainer: 'Taras Bondar',
    name: 'Circuit Fitness',
    description: 'Station-based interval training for general fitness.',
    sport: 'FITNESS',
    level: 'INTERMEDIATE',
    ageCategory: 'ADULTS',
    weekdays: [1, 3, 5],
    start: '18:30',
    minutes: 60,
    capacity: 15,
    price: 200 * HRYVNIA,
  },
  {
    hall: 'Main pitch',
    trainer: 'Andrii Melnyk',
    name: 'Junior Football',
    description: 'Ball control and small-sided games for children.',
    sport: 'FOOTBALL',
    level: 'BEGINNER',
    ageCategory: 'KIDS',
    weekdays: [1, 3],
    start: '16:00',
    minutes: 60,
    capacity: 14,
    price: 180 * HRYVNIA,
  },
  {
    hall: 'Main pitch',
    trainer: 'Andrii Melnyk',
    name: 'Adult Football League',
    description: 'Weekly matches with a coach refereeing and giving feedback.',
    sport: 'FOOTBALL',
    level: 'INTERMEDIATE',
    ageCategory: 'ADULTS',
    weekdays: [2, 4],
    start: '20:00',
    minutes: 90,
    capacity: 14,
    price: 220 * HRYVNIA,
  },
  {
    hall: 'Basketball court',
    trainer: 'Andrii Melnyk',
    name: 'Teen Basketball',
    description: 'Shooting, passing and team play for teenagers.',
    sport: 'BASKETBALL',
    level: 'INTERMEDIATE',
    ageCategory: 'TEENS',
    weekdays: [2, 5],
    start: '17:00',
    minutes: 90,
    capacity: 12,
    price: 200 * HRYVNIA,
  },
  {
    hall: 'Tennis court 1',
    trainer: 'Taras Bondar',
    name: 'Tennis Basics',
    description: 'Grip, forehand and backhand for new players.',
    sport: 'TENNIS',
    level: 'BEGINNER',
    ageCategory: 'ADULTS',
    weekdays: [2, 4, 6],
    start: '17:00',
    minutes: 60,
    capacity: 4,
    price: 350 * HRYVNIA,
  },
  {
    hall: 'Pool 25 m',
    trainer: 'Iryna Shevchenko',
    name: 'Learn to Swim',
    description:
      'First lessons in water for children, with a coach in the pool.',
    sport: 'SWIMMING',
    level: 'BEGINNER',
    ageCategory: 'KIDS',
    weekdays: [1, 3, 5],
    start: '16:00',
    minutes: 60,
    capacity: 8,
    price: 300 * HRYVNIA,
  },
  {
    hall: 'Pool 25 m',
    trainer: 'Iryna Shevchenko',
    name: 'Adult Swim Training',
    description: 'Endurance sets and stroke correction for adults.',
    sport: 'SWIMMING',
    level: 'INTERMEDIATE',
    ageCategory: 'ADULTS',
    weekdays: [2, 4, 6],
    start: '19:00',
    minutes: 60,
    capacity: 10,
    price: 320 * HRYVNIA,
  },
];

// Whole-hall rentals: capacity 1, every day, away from the section times above.
const RENTALS: RentalSeed[] = [
  { hall: 'Main pitch', start: '10:00', minutes: 90, price: 1200 * HRYVNIA },
  {
    hall: 'Basketball court',
    start: '14:00',
    minutes: 90,
    price: 800 * HRYVNIA,
  },
  { hall: 'Tennis court 1', start: '12:00', minutes: 60, price: 400 * HRYVNIA },
];

/**
 * Inserts the demo catalogue. Safe to run on every start: rows are matched by name,
 * and a slot is skipped when its hall already has one at the same start time (even a
 * deactivated one), so repeated runs only top up days that came into the window.
 */
export async function seedCatalog(dataSource: DataSource): Promise<void> {
  const hallIds = new Map<string, string>();
  for (const center of CENTERS) {
    const centerId = await upsert(
      dataSource,
      'sports_centers',
      'lower(name) = lower($1)',
      [center.name],
      'INSERT INTO sports_centers (name, address) VALUES ($1, $2) RETURNING id',
      [center.name, center.address],
    );
    for (const hall of center.halls) {
      const hallId = await upsert(
        dataSource,
        'halls',
        'center_id = $1 AND lower(name) = lower($2)',
        [centerId, hall.name],
        'INSERT INTO halls (center_id, name, sport) VALUES ($1, $2, $3) RETURNING id',
        [centerId, hall.name, hall.sport],
      );
      hallIds.set(hall.name, hallId);
    }
  }

  const trainerIds = new Map<string, string>();
  for (const trainer of TRAINERS) {
    trainerIds.set(
      trainer.name,
      await upsert(
        dataSource,
        'trainers',
        'lower(name) = lower($1)',
        [trainer.name],
        'INSERT INTO trainers (name, bio, sports) VALUES ($1, $2, $3) RETURNING id',
        [trainer.name, trainer.bio, trainer.sports],
      ),
    );
  }

  for (const section of SECTIONS) {
    const hallId = required(hallIds, section.hall);
    const trainerId = required(trainerIds, section.trainer);
    const sectionId = await upsert(
      dataSource,
      'sections',
      'hall_id = $1 AND lower(name) = lower($2)',
      [hallId, section.name],
      `INSERT INTO sections (hall_id, trainer_id, name, description, sport, level, age_category)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
      [
        hallId,
        trainerId,
        section.name,
        section.description,
        section.sport,
        section.level,
        section.ageCategory,
      ],
    );
    await seedSlots(dataSource, {
      hallId,
      sectionId,
      trainerId,
      weekdays: section.weekdays,
      start: section.start,
      minutes: section.minutes,
      capacity: section.capacity,
      price: section.price,
    });
  }

  for (const rental of RENTALS) {
    await seedSlots(dataSource, {
      hallId: required(hallIds, rental.hall),
      sectionId: null,
      trainerId: null,
      weekdays: [1, 2, 3, 4, 5, 6, 7],
      start: rental.start,
      minutes: rental.minutes,
      capacity: 1,
      price: rental.price,
    });
  }
}

interface SlotSeed {
  hallId: string;
  sectionId: string | null;
  trainerId: string | null;
  weekdays: number[];
  start: string;
  minutes: number;
  capacity: number;
  price: number;
}

async function seedSlots(
  dataSource: DataSource,
  slot: SlotSeed,
): Promise<void> {
  // The day list and the Kyiv wall-clock to UTC conversion are done by PostgreSQL.
  // ON CONFLICT DO NOTHING also absorbs the overlap exclusion constraints.
  await dataSource.query(
    `INSERT INTO schedule_slots
       (hall_id, section_id, trainer_id, starts_at, ends_at, capacity, price_minor)
     SELECT $1, $2, $3, day.starts_at, day.starts_at + make_interval(mins => $6), $7, $8
     FROM (
       SELECT (d::date + $5::time) AT TIME ZONE 'Europe/Kyiv' AS starts_at
       FROM generate_series(
         (now() AT TIME ZONE 'Europe/Kyiv')::date,
         (now() AT TIME ZONE 'Europe/Kyiv')::date + ${SEED_DAYS - 1},
         interval '1 day'
       ) AS d
       WHERE extract(isodow FROM d) = ANY($4::int[])
     ) AS day
     WHERE day.starts_at > now()
       AND NOT EXISTS (
         SELECT 1 FROM schedule_slots existing
         WHERE existing.hall_id = $1 AND existing.starts_at = day.starts_at
       )
     ON CONFLICT DO NOTHING`,
    [
      slot.hallId,
      slot.sectionId,
      slot.trainerId,
      slot.weekdays,
      slot.start,
      slot.minutes,
      slot.capacity,
      slot.price,
    ],
  );
}

async function upsert(
  dataSource: DataSource,
  table: string,
  lookupWhere: string,
  lookupParams: unknown[],
  insertSql: string,
  insertParams: unknown[],
): Promise<string> {
  const found = await dataSource.query(
    `SELECT id FROM ${table} WHERE ${lookupWhere}`,
    lookupParams,
  );
  if (found.length > 0) return found[0].id as string;
  const inserted = await dataSource.query(insertSql, insertParams);
  return inserted[0].id as string;
}

function required(ids: Map<string, string>, name: string): string {
  const id = ids.get(name);
  if (!id) throw new Error(`Seed data refers to unknown "${name}"`);
  return id;
}
