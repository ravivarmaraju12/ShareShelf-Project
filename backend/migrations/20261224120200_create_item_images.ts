import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('item_images', (t) => {
    t.increments('id');
    t.integer('item_id').unsigned().notNullable().references('id').inTable('items');
    t.string('file_name', 100).notNullable();
    t.timestamp('created_at').notNullable().defaultTo(knex.fn.now());
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTable('item_images');
}
