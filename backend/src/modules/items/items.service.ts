import fs from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { env } from '../../config/env';
import {
  AVAILABILITY_STATUS,
  MAX_IMAGES_PER_ITEM,
} from '../../common/constants';
import { BadRequest, Conflict, NotFound } from '../../common/errors';
import { detectImageType } from '../../common/image-type';
import { normalizeToJpeg } from '../../common/image-processing';
import { itemImageUrl } from '../../common/image-url';
import { borrowingRequestsRepository } from '../borrowing-requests/borrowing-requests.repository';
import { categoriesRepository } from '../categories/categories.repository';
import { ImageRecord, itemImagesRepository } from './item-images.repository';
import { ItemRecord, itemsRepository } from './items.repository';
import { ItemInput, OwnerAvailability } from './items.schema';

const imageDir = path.resolve(env.ITEM_IMAGE_DIR);

async function removeImageFile(fileName: string): Promise<void> {
  try {
    await fs.unlink(path.join(imageDir, path.basename(fileName)));
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== 'ENOENT') {
      console.error('Could not delete item image', err);
    }
  }
}

// The owner view. Exact coordinates are included here and nowhere else.
function toDto(item: ItemRecord, images: ImageRecord[]) {
  return {
    id: item.id,
    category_id: item.category_id,
    category_name: item.category_name,
    name: item.name,
    description: item.description,
    item_condition: item.item_condition,
    price_per_day: Number(item.price_per_day),
    pickup_latitude: Number(item.pickup_latitude),
    pickup_longitude: Number(item.pickup_longitude),
    approximate_location: item.approximate_location,
    availability_status: item.availability_status,
    created_at: item.created_at,
    updated_at: item.updated_at,
    images: images.map((i) => ({ id: i.id, url: itemImageUrl(i.file_name) })),
  };
}

async function requireOwned(id: number, ownerId: number): Promise<ItemRecord> {
  const item = await itemsRepository.findOwned(id, ownerId);
  if (!item) throw NotFound('Item not found');
  return item;
}

async function loadDto(id: number, ownerId: number) {
  const item = await requireOwned(id, ownerId);
  const images = await itemImagesRepository.findByItemIds([id]);
  return toDto(item, images);
}

async function requireCategory(categoryId: number): Promise<void> {
  if (!(await categoriesRepository.exists(categoryId))) throw BadRequest('Unknown category');
}

export const itemsService = {
  async assertOwned(id: number, ownerId: number): Promise<void> {
    await requireOwned(id, ownerId);
  },

  async listMine(ownerId: number) {
    const items = await itemsRepository.findAllByOwner(ownerId);
    const images = await itemImagesRepository.findByItemIds(items.map((i) => i.id));

    const byItem = new Map<number, ImageRecord[]>();
    for (const image of images) {
      const list = byItem.get(image.item_id) ?? [];
      list.push(image);
      byItem.set(image.item_id, list);
    }
    return items.map((item) => toDto(item, byItem.get(item.id) ?? []));
  },

  getMine(id: number, ownerId: number) {
    return loadDto(id, ownerId);
  },

  async create(ownerId: number, input: ItemInput) {
    await requireCategory(input.category_id);
    const id = await itemsRepository.create(ownerId, input);
    return loadDto(id, ownerId);
  },

  async update(id: number, ownerId: number, input: ItemInput) {
    await requireCategory(input.category_id);
    await itemsRepository.update(id, ownerId, input);
    return loadDto(id, ownerId);
  },

  async setAvailability(id: number, ownerId: number, status: OwnerAvailability) {
    const changed = await itemsRepository.setAvailability(id, ownerId, status);
    if (changed === 0) {
      const current = await requireOwned(id, ownerId);
      if (current.availability_status === AVAILABILITY_STATUS.BORROWED) {
        throw Conflict('Item is currently borrowed');
      }
      if (current.availability_status !== status) {
        throw Conflict('Availability could not be changed, please try again');
      }
    }
    return loadDto(id, ownerId);
  },

  async remove(id: number, ownerId: number): Promise<void> {
    const changed = await itemsRepository.softDelete(id, ownerId);
    if (changed === 0) {
      const current = await requireOwned(id, ownerId);
      if (current.availability_status === AVAILABILITY_STATUS.BORROWED) {
        throw Conflict('Item is currently borrowed and cannot be removed');
      }
      throw Conflict('Item could not be removed, please try again');
    }
    await borrowingRequestsRepository.rejectPendingForItem(id, 'The item was removed by its owner');
    // Image files are kept on purpose: borrowing history still refers to the item.
  },

  async addImage(itemId: number, ownerId: number, file?: Express.Multer.File) {
    if (!file) throw BadRequest('Image file is required');
    if (!detectImageType(file.buffer)) throw BadRequest('Image must be a JPEG or PNG file');

    const processed = await normalizeToJpeg(file.buffer);
    const fileName = `${randomUUID()}.jpg`;

    await fs.mkdir(imageDir, { recursive: true });
    await fs.writeFile(path.join(imageDir, fileName), processed, { flag: 'wx', mode: 0o644 });

    try {
      const result = await itemImagesRepository.addIfRoom(itemId, ownerId, fileName, MAX_IMAGES_PER_ITEM);
      if (result.outcome === 'item-not-found') throw NotFound('Item not found');
      if (result.outcome === 'limit') {
        throw Conflict(`An item can have at most ${MAX_IMAGES_PER_ITEM} images`);
      }
      return { id: result.id, url: itemImageUrl(fileName) };
    } catch (err) {
      await removeImageFile(fileName);
      throw err;
    }
  },

  async removeImage(itemId: number, imageId: number, ownerId: number): Promise<void> {
    const result = await itemImagesRepository.remove(imageId, itemId, ownerId);
    if (result.outcome === 'item-not-found') throw NotFound('Item not found');
    if (result.outcome === 'image-not-found') throw NotFound('Image not found');
    await removeImageFile(result.fileName);
  },
};
