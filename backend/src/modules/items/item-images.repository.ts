import type { Knex } from 'knex';
import { db } from '../../config/db';

export interface ImageRecord {
  id: number;
  item_id: number;
  file_name: string;
}

function lockOwnedItem(trx: Knex.Transaction, itemId: number, ownerId: number) {
  return trx('items')
    .where({ id: itemId, owner_id: ownerId })
    .whereNull('deleted_at')
    .forUpdate()
    .first('id');
}

export const itemImagesRepository = {
  async findByItemIds(itemIds: number[]): Promise<ImageRecord[]> {
    if (itemIds.length === 0) return [];
    const rows = await db('item_images')
      .select('id', 'item_id', 'file_name')
      .whereIn('item_id', itemIds)
      .orderBy('id');
    return rows;
  },

  // The item lock serializes uploads with each other and with soft deletion.
  async addIfRoom(itemId: number, ownerId: number, fileName: string, max: number) {
    return db.transaction(async (trx) => {
      if (!(await lockOwnedItem(trx, itemId, ownerId))) return { outcome: 'item-not-found' } as const;
      const [{ count }] = await trx('item_images').where({ item_id: itemId }).count({ count: '*' });
      if (Number(count) >= max) return { outcome: 'limit' } as const;
      const [id] = await trx('item_images').insert({ item_id: itemId, file_name: fileName });
      return { outcome: 'added', id } as const;
    });
  },

  async remove(id: number, itemId: number, ownerId: number) {
    return db.transaction(async (trx) => {
      if (!(await lockOwnedItem(trx, itemId, ownerId))) return { outcome: 'item-not-found' } as const;
      const image = await trx<ImageRecord>('item_images')
        .where({ id, item_id: itemId })
        .first('file_name');
      if (!image) return { outcome: 'image-not-found' } as const;
      await trx('item_images').where({ id, item_id: itemId }).delete();
      return { outcome: 'removed', fileName: image.file_name } as const;
    });
  },
};
