import { db } from '../../config/db';
import { AvailabilityStatus, AVAILABILITY_STATUS, ItemCondition } from '../../common/constants';

export interface ItemRecord {
  id: number;
  category_id: number;
  category_name: string;
  name: string;
  description: string;
  item_condition: ItemCondition;
  price_per_day: string | number;
  // MySQL returns DECIMAL columns as strings, so the service converts them with Number().
  pickup_latitude: string | number;
  pickup_longitude: string | number;
  approximate_location: string;
  availability_status: AvailabilityStatus;
  created_at: Date;
  updated_at: Date;
}

export interface ItemData {
  name: string;
  category_id: number;
  description: string;
  item_condition: ItemCondition;
  price_per_day: number;
  pickup_latitude: number;
  pickup_longitude: number;
  approximate_location: string;
}

function selectItems() {
  return db('items')
    .join('item_categories as c', 'c.id', 'items.category_id')
    .whereNull('items.deleted_at')
    .select(
      'items.id',
      'items.category_id',
      'c.name as category_name',
      'items.name',
      'items.description',
      'items.item_condition',
      'items.price_per_day',
      'items.pickup_latitude',
      'items.pickup_longitude',
      'items.approximate_location',
      'items.availability_status',
      'items.created_at',
      'items.updated_at',
    );
}

export const itemsRepository = {
  async findAllByOwner(ownerId: number): Promise<ItemRecord[]> {
    const rows = await selectItems().where('items.owner_id', ownerId).orderBy('items.id', 'desc');
    return rows;
  },

  async findOwned(id: number, ownerId: number): Promise<ItemRecord | undefined> {
    const row = await selectItems()
      .where({ 'items.id': id, 'items.owner_id': ownerId })
      .first();
    return row;
  },

  async create(ownerId: number, data: ItemData): Promise<number> {
    const [id] = await db('items').insert({ ...data, owner_id: ownerId });
    return id;
  },

  async update(id: number, ownerId: number, data: ItemData): Promise<number> {
    return db('items').where({ id, owner_id: ownerId }).whereNull('deleted_at').update(data);
  },

  // The status check must be in the write so a concurrent borrowing approval cannot slip past it.
  async setAvailability(
    id: number,
    ownerId: number,
    status: AvailabilityStatus,
  ): Promise<number> {
    return db('items')
      .where({ id, owner_id: ownerId })
      .whereNull('deleted_at')
      .whereNot('availability_status', AVAILABILITY_STATUS.BORROWED)
      .update({ availability_status: status });
  },

  async softDelete(id: number, ownerId: number): Promise<number> {
    return db('items')
      .where({ id, owner_id: ownerId })
      .whereNull('deleted_at')
      .whereNot('availability_status', AVAILABILITY_STATUS.BORROWED)
      .update({ deleted_at: db.fn.now() });
  },
};
