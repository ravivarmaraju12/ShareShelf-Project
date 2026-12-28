import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('borrowings', (t) => {
    t.increments('id');
    t.integer('request_id').unsigned().notNullable().unique().references('id').inTable('borrowing_requests');
    t.integer('item_id').unsigned().notNullable().references('id').inTable('items');
    t.integer('owner_id').unsigned().notNullable().references('id').inTable('users');
    t.integer('borrower_id').unsigned().notNullable().references('id').inTable('users');
    t.date('start_date').notNullable();
    t.date('due_date').notNullable();
    t.timestamp('returned_at').nullable();
    // RETURN_PENDING and COMPLETED are used by the next module (returns). They are defined now so the table never has to change.
    t.enu('status', ['ACTIVE', 'RETURN_PENDING', 'COMPLETED']).notNullable().defaultTo('ACTIVE');
    t.timestamp('created_at').notNullable().defaultTo(knex.fn.now());
    t.timestamp('updated_at')
      .notNullable()
      .defaultTo(knex.raw('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP'));

    t.index(['borrower_id', 'status'], 'idx_borrowings_borrower');
    t.index(['owner_id', 'status'], 'idx_borrowings_owner');
    t.index(['item_id', 'status'], 'idx_borrowings_item');
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTable('borrowings');
}
