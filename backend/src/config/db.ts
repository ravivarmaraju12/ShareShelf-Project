import knex from 'knex';
import { mysqlConnection } from '../../db-connection';
import { env } from './env';

export const db = knex({
  client: 'mysql2',
  connection: mysqlConnection({
    host: env.DB_HOST,
    port: env.DB_PORT,
    user: env.DB_USER,
    password: env.DB_PASSWORD,
    database: env.DB_NAME,
  }),
});