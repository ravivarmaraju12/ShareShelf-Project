import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('kyc_verifications', (t) => {
    t.increments('id');
    t.integer('user_id')
      .unsigned()
      .notNullable()
      .unique()
      .references('id')
      .inTable('users');
    t.string('full_name', 100).notNullable();
    t.string('phone_number', 20).notNullable();
    t.string('identity_type', 50).notNullable();
    t.string('document_path', 255).notNullable();
    t.enu('status', ['PENDING', 'VERIFIED']).notNullable().defaultTo('PENDING');
    t.timestamp('submitted_at').notNullable().defaultTo(knex.fn.now());
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTable('kyc_verifications');
}