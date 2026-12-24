import { db } from '../../config/db';

export interface CategoryRow {
  id: number;
  name: string;
  description: string | null;
}

export const categoriesRepository = {
  async findAll(): Promise<CategoryRow[]> {
    const rows = await db('item_categories')
      .select('id', 'name', 'description')
      .orderByRaw("(name = 'Other'), name");
    return rows;
  },

  async exists(id: number): Promise<boolean> {
    const row = await db('item_categories').where({ id }).first('id');
    return row !== undefined;
  },
};
