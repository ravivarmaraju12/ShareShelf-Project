import { db } from '../../config/db';
import { EARTH_RADIUS_KM, MODERATE_MAX_KM, NEARBY_MAX_KM } from '../../common/distance';
import { ItemCondition } from '../../common/constants';

interface DistanceQuery {
  userId: number;
  lat: number;
  lng: number;
  categoryId?: number;
  text?: string;
  band: 'ALL' | 'NEARBY' | 'MODERATE';
}

export interface DiscoveryQuery extends DistanceQuery {
  limit: number;
  offset: number;
}

export interface DiscoveryRow {
  id: number;
  category_id: number;
  category_name: string;
  name: string;
  item_condition: ItemCondition;
  price_per_day: string | number;
  approximate_location: string;
  distance_km: number;
}

export interface DiscoveryDetailRow {
  id: number;
  category_id: number;
  category_name: string;
  name: string;
  description: string;
  item_condition: ItemCondition;
  price_per_day: string | number;
  approximate_location: string;
  owner_name: string;
}

// MySQL treats backslash as the LIKE escape character.
const escapeLike = (value: string): string => value.replace(/[\\%_]/g, (ch) => '\\' + ch);

// LEAST(1, ...) protects ASIN from floating point results slightly above 1.
function eligibleWithDistance(q: DistanceQuery) {
  const distance = db.raw(
    'ROUND(? * 2 * ASIN(SQRT(LEAST(1, ' +
      'POW(SIN(RADIANS(i.pickup_latitude - ?) / 2), 2) + ' +
      'COS(RADIANS(?)) * COS(RADIANS(i.pickup_latitude)) * ' +
      'POW(SIN(RADIANS(i.pickup_longitude - ?) / 2), 2)' +
    '))), 3) AS distance_km',
    [EARTH_RADIUS_KM, q.lat, q.lat, q.lng],
  );

  const query = db('items as i')
    .join('item_categories as c', 'c.id', 'i.category_id')
    .whereNull('i.deleted_at')
    .where('i.availability_status', 'AVAILABLE')
    .whereNot('i.owner_id', q.userId)
    .select(
      'i.id',
      'i.category_id',
      'c.name as category_name',
      'i.name',
      'i.item_condition',
      'i.price_per_day',
      'i.approximate_location',
      distance,
    );

  if (q.categoryId !== undefined) query.where('i.category_id', q.categoryId);
  if (q.text !== undefined) {
    const pattern = '%' + escapeLike(q.text) + '%';
    query.where((b) => b.where('i.name', 'like', pattern).orWhere('i.description', 'like', pattern));
  }
  return query;
}

function withinBands(q: DistanceQuery) {
  const outer = db
    .from(eligibleWithDistance(q).as('d'))
    .where('d.distance_km', '<=', MODERATE_MAX_KM);
  if (q.band === 'NEARBY') outer.where('d.distance_km', '<=', NEARBY_MAX_KM);
  if (q.band === 'MODERATE') outer.where('d.distance_km', '>', NEARBY_MAX_KM);
  return outer;
}

export const discoveryRepository = {
  async categories(userId: number, lat: number, lng: number) {
    const rows = await withinBands({ userId, lat, lng, band: 'ALL' })
      .select('d.category_id as id', 'd.category_name as name')
      .count({ item_count: '*' })
      .groupBy('d.category_id', 'd.category_name')
      .orderBy('item_count', 'desc')
      .orderBy('name', 'asc');
    return rows.map(({ id, name, item_count }) => ({ id, name, item_count: Number(item_count) }));
  },

  async search(q: DiscoveryQuery): Promise<{ rows: DiscoveryRow[]; total: number }> {
    const rows = await withinBands(q)
      .select<(Omit<DiscoveryRow, 'distance_km'> & { distance_km: number | string })[]>('d.*')
      .orderBy('d.distance_km', 'asc')
      .orderBy('d.id', 'asc')
      .limit(q.limit)
      .offset(q.offset);

    const [{ count }] = await withinBands(q).count({ count: '*' });

    return {
      rows: rows.map((r) => ({ ...r, distance_km: Number(r.distance_km) })),
      total: Number(count),
    };
  },

  async findDetail(id: number, userId: number): Promise<DiscoveryDetailRow | undefined> {
    const row = await db('items as i')
      .join('item_categories as c', 'c.id', 'i.category_id')
      .join('users as u', 'u.id', 'i.owner_id')
      .whereNull('i.deleted_at')
      .where('i.availability_status', 'AVAILABLE')
      .where('i.id', id)
      .whereNot('i.owner_id', userId)
      .first(
        'i.id',
        'i.category_id',
        'c.name as category_name',
        'i.name',
        'i.description',
        'i.item_condition',
        'i.price_per_day',
        'i.approximate_location',
        'u.name as owner_name',
      );
    return row;
  },
};
