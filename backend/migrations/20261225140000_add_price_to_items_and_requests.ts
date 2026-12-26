import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.alterTable('items', (t) => {
    t.decimal('price_per_day', 10, 2).notNullable().defaultTo(0);
  });
  await knex.schema.alterTable('borrowing_requests', (t) => {
    // Keep the agreed price even when the listing price changes.
    t.decimal('price_per_day', 10, 2).notNullable().defaultTo(0);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.alterTable('borrowing_requests', (t) => t.dropColumn('price_per_day'));
  await knex.schema.alterTable('items', (t) => t.dropColumn('price_per_day'));
}
