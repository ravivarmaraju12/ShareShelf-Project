import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('items', (t) => {
    t.increments('id');
    t.integer('owner_id').unsigned().notNullable().references('id').inTable('users');
    t.integer('category_id').unsigned().notNullable().references('id').inTable('item_categories');
    t.string('name', 120).notNullable();
    t.text('description').notNullable();
    t.string('item_condition', 20).notNullable();
    t.decimal('pickup_latitude', 9, 6).notNullable();
    t.decimal('pickup_longitude', 9, 6).notNullable();
    t.string('approximate_location', 150).notNullable();
    t.enu('availability_status', ['AVAILABLE', 'UNAVAILABLE', 'BORROWED'])
      .notNullable()
      .defaultTo('AVAILABLE');
    t.timestamp('created_at').notNullable().defaultTo(knex.fn.now());
    t.timestamp('updated_at')
      .notNullable()
      .defaultTo(knex.raw('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP'));
    t.timestamp('deleted_at').nullable();

    t.index(['availability_status', 'category_id'], 'idx_items_discovery');
    t.index(['owner_id', 'deleted_at'], 'idx_items_owner');
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTable('items');
}
