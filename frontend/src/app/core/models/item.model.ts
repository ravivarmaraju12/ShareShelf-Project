export type AvailabilityStatus = 'AVAILABLE' | 'UNAVAILABLE' | 'BORROWED';

export interface ItemImage {
  id: number;
  url: string; // a path such as /files/items/<name>.jpg. Use ItemsService.imageUrl() to show it.
}

export interface Item {
  id: number;
  category_id: number;
  category_name: string;
  name: string;
  description: string;
  item_condition: string;
  price_per_day: number;
  pickup_latitude: number;
  pickup_longitude: number;
  approximate_location: string;
  availability_status: AvailabilityStatus;
  created_at: string;
  updated_at: string;
  images: ItemImage[];
}

export interface ItemInput {
  name: string;
  category_id: number;
  description: string;
  item_condition: string;
  price_per_day: number;
  pickup_latitude: number;
  pickup_longitude: number;
  approximate_location: string;
}

export interface Category {
  id: number;
  name: string;
  description: string | null;
}

// Must match ITEM_CONDITIONS in backend/src/common/constants.ts exactly.
export const ITEM_CONDITION_OPTIONS = [
  { value: 'NEW', label: 'New' },
  { value: 'LIKE_NEW', label: 'Like new' },
  { value: 'GOOD', label: 'Good' },
  { value: 'FAIR', label: 'Fair' },
  { value: 'WORN', label: 'Worn' },
] as const;

export const conditionLabel = (value: string): string =>
  ITEM_CONDITION_OPTIONS.find((c) => c.value === value)?.label ?? value;

// Must match MAX_IMAGES_PER_ITEM and MAX_UPLOAD_MB on the backend.
export const MAX_IMAGES_PER_ITEM = 5;
export const MAX_PRICE_PER_DAY = 100000;
export const ITEM_IMAGE_MAX_MB = 5;
export const ITEM_IMAGE_ALLOWED_TYPES = ['image/jpeg', 'image/png'];
