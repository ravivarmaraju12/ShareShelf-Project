import { Conflict, NotFound } from '../../common/errors';
import { itemImageUrl } from '../../common/image-url';
import { itemImagesRepository } from '../items/item-images.repository';
import { BorrowingView, borrowingsRepository } from './borrowings.repository';

async function toDtos(rows: BorrowingView[], viewerId: number, lending: boolean) {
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
      price_per_day: Number(row.price_per_day),
      ...(row.owner_id === viewerId && row.borrower_id !== viewerId
        ? { borrower_email: row.borrower_email, ...(lending ? { borrower_phone: row.borrower_phone } : {}) }
        : {}),
    };
  });
}

async function findViewOrThrow(id: number) {
  const row = await borrowingsRepository.findViewById(id);
  if (!row) throw NotFound('Borrowing not found');
  return row;
}

async function loadDto(id: number, viewerId: number, lending: boolean) {
  const [borrowing] = await toDtos([await findViewOrThrow(id)], viewerId, lending);
  return borrowing;
}

export const borrowingsService = {
  async list(userId: number, role: 'borrowed' | 'lent') {
    return toDtos(await borrowingsRepository.listFor(userId, role), userId, role === 'lent');
  },

  async markReturned(id: number, borrowerId: number) {
    const changed = await borrowingsRepository.markReturned(id, borrowerId);
    if (changed === 0) {
      const borrowing = await findViewOrThrow(id);
      if (borrowing.borrower_id !== borrowerId) throw NotFound('Borrowing not found');
      throw Conflict('A return can only be recorded for an active borrowing');
    }
    return loadDto(id, borrowerId, false);
  },

  async confirmReturn(id: number, ownerId: number) {
    switch (await borrowingsRepository.confirmReturn(id, ownerId)) {
      case 'NOT_FOUND':
        throw NotFound('Borrowing not found');
      case 'NOT_RETURNED':
        throw Conflict('The borrower has not recorded the return yet');
      case 'ALREADY_COMPLETED':
        throw Conflict('This borrowing is already completed');
      case 'OK':
        return loadDto(id, ownerId, true);
    }
  },
};
