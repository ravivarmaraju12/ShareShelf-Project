import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.alterTable('users', (t) => {
    t.decimal('location_latitude', 9, 6).nullable();
    t.decimal('location_longitude', 9, 6).nullable();
    t.timestamp('location_updated_at').nullable();
  });
  await knex.raw(
    'ALTER TABLE users ADD CONSTRAINT chk_users_location_pair CHECK ((location_latitude IS NULL) = (location_longitude IS NULL))',
  );
}

export async function down(knex: Knex): Promise<void> {
  await knex.raw('ALTER TABLE users DROP CHECK chk_users_location_pair');
  await knex.schema.alterTable('users', (t) => {
    t.dropColumns('location_latitude', 'location_longitude', 'location_updated_at');
  });
}
