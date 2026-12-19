import type { DataSource } from 'typeorm';

const DAY_MS = 86_400_000;
const RUNNING_DAYS = 90;

const PROMOTIONS = [
  {
    title: 'Open doors month',
    description:
      'Try any section of our centres this season. Prices and loyalty cards stay as they are; this is an invitation, not a discount.',
    sport: null,
  },
  {
    title: 'Swimming for beginners',
    description:
      'New beginner groups in our pools start this month. Look at the swimming sections for free places.',
    sport: 'SWIMMING',
  },
] as const;

/**
 * Two demo announcements, added only while there are no promotions at all (same rule as
 * the demo plans: an administrator may deactivate them and they must not come back). They
 * are inserted as already announced without notifications: nobody has signed up yet.
 */
export async function seedPromotions(dataSource: DataSource): Promise<void> {
  const [{ count }] = await dataSource.query<{ count: number }[]>(
    'SELECT count(*)::int AS count FROM promotions',
  );
  if (count > 0) return;
  const now = new Date();
  const endsAt = new Date(now.getTime() + RUNNING_DAYS * DAY_MS);
  for (const promotion of PROMOTIONS) {
    await dataSource.query(
      `INSERT INTO promotions (title, description, sport, starts_at, ends_at, published_at)
       VALUES ($1, $2, $3, $4, $5, $4)`,
      [promotion.title, promotion.description, promotion.sport, now, endsAt],
    );
  }
}
