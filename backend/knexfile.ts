import 'dotenv/config';
import type { Knex } from 'knex';
import { mysqlConnection } from './db-connection';

const config: Knex.Config = {
  client: 'mysql2',
  connection: mysqlConnection({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT ?? 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
  }),
  migrations: { directory: './migrations', extension: 'ts' },
  seeds: { directory: './seeds', extension: 'ts' },
};

export default config;