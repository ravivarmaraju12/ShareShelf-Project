import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('item_categories', (t) => {
    t.increments('id');
    t.string('name', 80).notNullable().unique();
    t.string('description', 255);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTable('item_categories');
}
