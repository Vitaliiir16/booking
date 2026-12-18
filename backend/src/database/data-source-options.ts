import type { DataSourceOptions } from 'typeorm';
import type { Environment } from '../config/environment.js';
import { migrations } from './migrations/index.js';

export function buildDataSourceOptions(
  database: Environment['database'],
): DataSourceOptions {
  return {
    type: 'postgres',
    host: database.host,
    port: database.port,
    username: database.username,
    password: database.password,
    database: database.name,
    migrations,
    synchronize: false,
    migrationsRun: false,
  };
}
