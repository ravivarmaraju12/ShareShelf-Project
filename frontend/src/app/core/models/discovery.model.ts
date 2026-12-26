import { ItemImage } from './item.model';

export type DiscoveryBand = 'NEARBY' | 'MODERATE';
export type DiscoveryBandFilter = 'ALL' | DiscoveryBand;

export interface DiscoverySearch {
  category_id?: number;
  q?: string;
  band: DiscoveryBandFilter;
  page: number;
  page_size: number;
}

export interface DiscoveryCategory {
  id: number;
  name: string;
  item_count: number;
}

export interface DiscoveryItem {
  id: number;
  name: string;
  category_id: number;
  category_name: string;
  item_condition: string;
  price_per_day: number;
  approximate_location: string;
  distance_km: number; // already rounded up to 0.5 km by the server
  band: DiscoveryBand;
  thumbnail_url: string | null;
}

export interface DiscoveryPage {
  items: DiscoveryItem[];
  total: number;
  page: number;
  page_size: number;
  has_more: boolean;
}

export interface DiscoveryItemDetail {
  id: number;
  name: string;
  description: string;
  category_id: number;
  category_name: string;
  item_condition: string;
  price_per_day: number;
  approximate_location: string;
  owner_name: string;
  images: ItemImage[];
}
