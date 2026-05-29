import 'reflect-metadata';
import { DataSource } from 'typeorm';
import * as path from 'path';

export const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.PGHOST || 'localhost',
  port: parseInt(process.env.PGPORT || '5432', 10),
  username: process.env.PGUSER || 'postgres',
  password: process.env.PGPASSWORD || 'postgres',
  database: process.env.PGDATABASE || 'uniconnect',

  ssl: process.env.PG_SSL === 'true'
    ? { rejectUnauthorized: false }
    : false,

  synchronize: false,
  logging: process.env.NODE_ENV === 'production'
    ? ['error', 'warn']
    : ['error', 'warn'],

  entities: [path.join(__dirname, 'entities', '*.entity.{ts,js}')],
  migrations: [path.join(__dirname, 'migrations', '*.{ts,js}')],
  migrationsRun: false,
});
