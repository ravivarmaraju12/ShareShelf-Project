import { RequestStatus } from '../../common/constants';
import { BadRequest, Conflict, NotFound } from '../../common/errors';
import { itemImageUrl } from '../../common/image-url';
import { itemImagesRepository } from '../items/item-images.repository';
import { CreateRequestInput } from './borrowing-requests.schema';
import { RequestView, borrowingRequestsRepository } from './borrowing-requests.repository';

async function toDtos(rows: RequestView[], viewerId: number) {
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
      requested_start_date: row.requested_start_date,
      requested_end_date: row.requested_end_date,
      message: row.message,
      response_note: row.response_note,
      created_at: row.created_at,
      decided_at: row.decided_at,
      item: {
        id: row.item_id,
        name: row.item_name,
        thumbnail_url: file ? itemImageUrl(file) : null,
      },
      owner_name: row.owner_name,
      borrower_name: row.borrower_name,
      price_per_day: Number(row.price_per_day),
      ...(row.owner_id === viewerId && row.borrower_id !== viewerId
        ? { borrower_email: row.borrower_email, borrower_phone: row.borrower_phone }
        : {}),
    };
  });
}

async function loadDto(id: number, viewerId: number) {
  const row = await borrowingRequestsRepository.findViewById(id);
  if (!row) throw NotFound('Request not found');
  const [dto] = await toDtos([row], viewerId);
  return dto;
}

export const borrowingRequestsService = {
  async create(borrowerId: number, input: CreateRequestInput) {
    const outcome = await borrowingRequestsRepository.create({
      itemId: input.item_id,
      borrowerId,
      startDate: input.requested_start_date,
      endDate: input.requested_end_date,
      message: input.message,
    });
    switch (outcome.kind) {
      case 'ITEM_NOT_FOUND':
        throw NotFound('Item not found');
      case 'OWN_ITEM':
        throw BadRequest('You cannot borrow your own item');
      case 'ITEM_NOT_AVAILABLE':
        throw Conflict('This item is not available for borrowing');
      case 'DUPLICATE':
        throw Conflict('You already have a pending request for this item');
      case 'CREATED':
        return loadDto(outcome.id, borrowerId);
    }
  },

  async listSent(userId: number, status?: RequestStatus) {
    return toDtos(await borrowingRequestsRepository.listSent(userId, status), userId);
  },

  async listReceived(userId: number, status?: RequestStatus) {
    return toDtos(await borrowingRequestsRepository.listReceived(userId, status), userId);
  },

  async approve(requestId: number, ownerId: number) {
    const outcome = await borrowingRequestsRepository.approve(requestId, ownerId);
    if (outcome === 'NOT_FOUND') throw NotFound('Request not found');
    if (outcome === 'NOT_PENDING') throw Conflict('Only pending requests can be approved');
    if (outcome === 'ITEM_NOT_AVAILABLE') {
      throw Conflict('The item must be marked available before approving');
    }
    return loadDto(requestId, ownerId);
  },

  async reject(requestId: number, ownerId: number, note?: string) {
    const outcome = await borrowingRequestsRepository.reject(requestId, ownerId, note);
    if (outcome === 'NOT_FOUND') throw NotFound('Request not found');
    if (outcome === 'NOT_PENDING') throw Conflict('Only pending requests can be rejected');
    return loadDto(requestId, ownerId);
  },

  async cancel(requestId: number, borrowerId: number) {
    const changed = await borrowingRequestsRepository.cancel(requestId, borrowerId);
    if (changed === 0) {
      const row = await borrowingRequestsRepository.findViewById(requestId);
      if (!row || row.borrower_id !== borrowerId) throw NotFound('Request not found');
      throw Conflict('Only pending requests can be cancelled');
    }
    return loadDto(requestId, borrowerId);
  },
};
