import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('borrowing_requests', (t) => {
    t.increments('id');
    t.integer('item_id').unsigned().notNullable().references('id').inTable('items');
    t.integer('borrower_id').unsigned().notNullable().references('id').inTable('users');
    t.date('requested_start_date').notNullable();
    t.date('requested_end_date').notNullable();
    t.string('message', 500).nullable();
    t.enu('status', ['PENDING', 'APPROVED', 'REJECTED', 'CANCELLED'])
      .notNullable()
      .defaultTo('PENDING');
    t.string('response_note', 255).nullable();
    t.timestamp('decided_at').nullable();
    t.timestamp('created_at').notNullable().defaultTo(knex.fn.now());
    t.timestamp('updated_at')
      .notNullable()
      .defaultTo(knex.raw('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP'));

    t.index(['item_id', 'status'], 'idx_requests_item_status');
    t.index(['borrower_id', 'status'], 'idx_requests_borrower');
  });

  await knex.raw(
    'ALTER TABLE borrowing_requests ADD CONSTRAINT chk_request_dates CHECK (requested_start_date <= requested_end_date)',
  );
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTable('borrowing_requests');
}
