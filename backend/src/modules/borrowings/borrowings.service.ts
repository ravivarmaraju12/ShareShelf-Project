import { itemImageUrl } from '../../common/image-url';
import { itemImagesRepository } from '../items/item-images.repository';
import { borrowingsRepository } from './borrowings.repository';

export const borrowingsService = {
  async list(userId: number, role: 'borrowed' | 'lent') {
    const rows = await borrowingsRepository.listFor(userId, role);
    const images = await itemImagesRepository.findByItemIds([...new Set(rows.map((r) => r.item_id))]);
    const firstImage = new Map<number, string>();
    for (const image of images) {
      if (!firstImage.has(image.item_id)) firstImage.set(image.item_id, image.file_name);
    }
    return rows.map((row) => {
      const file = firstImage.get(row.item_id);
      return {
        id: row.id,
        status: row.status,
        start_date: row.start_date,
        due_date: row.due_date,
        returned_at: row.returned_at,
        created_at: row.created_at,
        item: {
          id: row.item_id,
          name: row.item_name,
          thumbnail_url: file ? itemImageUrl(file) : null,
        },
        owner_name: row.owner_name,
        borrower_name: row.borrower_name,
        ...(role === 'lent' ? { borrower_email: row.borrower_email } : {}),
      };
    });
  },
};
