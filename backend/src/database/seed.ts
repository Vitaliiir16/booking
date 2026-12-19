import { PasswordHasher } from '@nestjs/authentication';
import { DataSource } from 'typeorm';
import { readEnvironment, validateEnvironment } from '../config/environment.js';
import { buildDataSourceOptions } from './data-source-options.js';
import { seedCatalog } from './seed-catalog.js';
import { seedMembershipPlans } from './seed-memberships.js';
import { seedPromotions } from './seed-promotions.js';

// Local demo accounts. Change these passwords before exposing the application.
const DEMO_USERS = [
  {
    email: 'admin@booking.local',
    name: 'Demo Admin',
    role: 'ADMIN',
    password: 'Admin12345',
  },
  {
    email: 'customer@booking.local',
    name: 'Demo Customer',
    role: 'CUSTOMER',
    password: 'Customer12345',
  },
] as const;

validateEnvironment(process.env);
const dataSource = new DataSource(
  buildDataSourceOptions(readEnvironment(process.env).database),
);
const hasher = new PasswordHasher();

await dataSource.initialize();
try {
  for (const user of DEMO_USERS) {
    const exists = await dataSource.query(
      'SELECT 1 FROM users WHERE lower(email) = $1',
      [user.email],
    );
    if (exists.length > 0) continue;
    await dataSource.query(
      'INSERT INTO users (email, password_hash, role, name) VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING',
      [user.email, await hasher.hash(user.password), user.role, user.name],
    );
  }
  await seedCatalog(dataSource);
  await seedMembershipPlans(dataSource);
  await seedPromotions(dataSource);
  console.log('Seed data is in place');
} finally {
  await dataSource.destroy();
}
