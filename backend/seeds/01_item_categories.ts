import type { Knex } from 'knex';

const CATEGORIES = [
  { name: 'Tools', description: 'Hand tools, power tools and workshop equipment' },
  { name: 'Electronics', description: 'Cameras, speakers, chargers, gadgets and devices' },
  { name: 'Books', description: 'Books, textbooks and magazines' },
  { name: 'Kitchen', description: 'Appliances, cookware and serving items' },
  { name: 'Garden', description: 'Gardening tools and outdoor equipment' },
  { name: 'Sports and Outdoors', description: 'Sports gear, camping and travel equipment' },
  { name: 'Household', description: 'Cleaning equipment, furniture and home items' },
  { name: 'Toys and Games', description: 'Board games, toys and party games' },
  { name: 'Other', description: 'Anything that does not fit another category' },
];

export async function seed(knex: Knex): Promise<void> {
  await knex('item_categories').insert(CATEGORIES).onConflict('name').merge();
}
