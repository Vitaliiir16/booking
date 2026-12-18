import { DataSource } from 'typeorm';
import { readEnvironment, validateEnvironment } from '../config/environment.js';
import { buildDataSourceOptions } from './data-source-options.js';

validateEnvironment(process.env);
const { database } = readEnvironment(process.env);
const dataSource = new DataSource(buildDataSourceOptions(database));

await dataSource.initialize();
try {
  const applied = await dataSource.runMigrations({ transaction: 'each' });
  console.log(
    applied.length > 0
      ? `Applied migrations: ${applied.map((m) => m.name).join(', ')}`
      : 'Database is up to date',
  );
} finally {
  await dataSource.destroy();
}
