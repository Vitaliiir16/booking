import type { DataSource } from 'typeorm';

const HRYVNIA = 100;

const PLANS = [
  { name: 'Single visit', type: 'SINGLE', price: 200, days: 30, visits: 1 },
  { name: 'Monthly', type: 'MONTHLY', price: 1500, days: 30, visits: null },
  { name: 'Corporate', type: 'CORPORATE', price: 6000, days: 90, visits: null },
] as const;

/**
 * Demo prices, added only while there are no plans at all. Matching by name would bring a
 * plan back under its old name after an administrator renamed it; plans are never deleted,
 * only deactivated, so "no plans yet" means exactly the first start.
 */
export async function seedMembershipPlans(
  dataSource: DataSource,
): Promise<void> {
  const [{ count }] = await dataSource.query<{ count: number }[]>(
    'SELECT count(*)::int AS count FROM membership_plans',
  );
  if (count > 0) return;
  for (const plan of PLANS) {
    await dataSource.query(
      `INSERT INTO membership_plans (name, type, price_minor, valid_days, visit_limit)
       VALUES ($1, $2, $3, $4, $5)`,
      [plan.name, plan.type, plan.price * HRYVNIA, plan.days, plan.visits],
    );
  }
}
