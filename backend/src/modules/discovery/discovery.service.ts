import { bandFor, distanceForDisplay } from '../../common/distance';
import { itemImageUrl } from '../../common/image-url';
import { AppError, NotFound } from '../../common/errors';
import { itemImagesRepository } from '../items/item-images.repository';
import { usersRepository } from '../users/users.repository';
import { discoveryRepository } from './discovery.repository';
import { SearchInput } from './discovery.schema';

async function requireLocation(userId: number) {
  const location = await usersRepository.findLocation(userId);
  if (!location) throw new AppError(400, 'Set your location first', 'LOCATION_REQUIRED');
  return location;
}

export const discoveryService = {
  async categories(userId: number) {
    const { lat, lng } = await requireLocation(userId);
    return discoveryRepository.categories(userId, lat, lng);
  },

  async search(userId: number, input: SearchInput) {
    const location = await requireLocation(userId);
    const { rows, total } = await discoveryRepository.search({
      userId,
      ...location,
      categoryId: input.category_id,
      text: input.q,
      band: input.band,
      limit: input.page_size,
      offset: (input.page - 1) * input.page_size,
    });

    const images = await itemImagesRepository.findByItemIds(rows.map((r) => r.id));
    const firstImage = new Map<number, string>();
    for (const image of images) {
      if (!firstImage.has(image.item_id)) firstImage.set(image.item_id, image.file_name);
    }

    const items = rows.flatMap((row) => {
      const band = bandFor(row.distance_km);
      if (band === null) return [];
      const file = firstImage.get(row.id);
      return [
        {
          id: row.id,
          name: row.name,
          category_id: row.category_id,
          category_name: row.category_name,
          item_condition: row.item_condition,
          price_per_day: Number(row.price_per_day),
          approximate_location: row.approximate_location,
          distance_km: distanceForDisplay(row.distance_km),
          band,
          thumbnail_url: file ? itemImageUrl(file) : null,
        },
      ];
    });

    return {
      items,
      total,
      page: input.page,
      page_size: input.page_size,
      has_more: input.page * input.page_size < total,
    };
  },

  async getDetail(id: number, userId: number) {
    const row = await discoveryRepository.findDetail(id, userId);
    if (!row) throw NotFound('Item not found');
    const images = await itemImagesRepository.findByItemIds([id]);
    return {
      id: row.id,
      name: row.name,
      description: row.description,
      category_id: row.category_id,
      category_name: row.category_name,
      item_condition: row.item_condition,
      price_per_day: Number(row.price_per_day),
      approximate_location: row.approximate_location,
      owner_name: row.owner_name,
      images: images.map((i) => ({ id: i.id, url: itemImageUrl(i.file_name) })),
    };
  },
};
