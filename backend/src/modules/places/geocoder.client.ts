import { env } from '../../config/env';
import { latitudeSchema, longitudeSchema } from '../../common/coordinates';
import { BadGateway, TooManyRequests } from '../../common/errors';

export interface Place {
  label: string;
  description: string;
  lat: number;
  lng: number;
}

interface NominatimPlace {
  lat: string;
  lon: string;
  display_name: string;
  address?: Record<string, string>;
}

const MIN_GAP_MS = 1100; // The public service allows one request per second for the whole app.
const MAX_QUEUE_MS = 5000;
const TIMEOUT_MS = 5000;
const CACHE_TTL_MS = 60 * 60 * 1000;
const CACHE_MAX = 500;

let nextSlot = 0;
const cache = new Map<string, { expires: number; value: unknown }>();

async function waitForSlot(): Promise<void> {
  const now = Date.now();
  const start = Math.max(now, nextSlot);
  if (start - now > MAX_QUEUE_MS) {
    throw TooManyRequests('Place search is busy, please try again in a moment', 'PLACES_BUSY');
  }
  nextSlot = start + MIN_GAP_MS;
  if (start > now) await new Promise((resolve) => setTimeout(resolve, start - now));
}

function shortLabel(place: NominatimPlace): string {
  const a = place.address ?? {};
  const area = a.neighbourhood ?? a.suburb ?? a.quarter ?? a.city_district ?? a.village ?? a.hamlet;
  const city = a.city ?? a.town ?? a.municipality ?? a.state_district ?? a.county ?? a.state;
  const unique = [...new Set([area, city].filter(Boolean))];
  const label = unique.length > 0
    ? unique.join(', ')
    : place.display_name.split(',').slice(0, 2).join(',').trim();
  return label.slice(0, 150);
}

function toPlace(place: NominatimPlace, lat?: number, lng?: number): Place {
  return {
    label: shortLabel(place),
    description: place.display_name.slice(0, 200),
    lat: lat ?? latitudeSchema.parse(place.lat),
    lng: lng ?? longitudeSchema.parse(place.lon),
  };
}

const unavailable = () => BadGateway('Place search is unavailable right now', 'GEOCODER_UNAVAILABLE');

async function call<T>(cacheKey: string, path: string, params: Record<string, string>): Promise<T> {
  const hit = cache.get(cacheKey);
  if (hit && hit.expires > Date.now()) return hit.value as T;

  await waitForSlot();

  let value: T;
  try {
    const url = new URL(path, env.GEOCODER_BASE_URL);
    for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
    const res = await fetch(url, {
      headers: { 'User-Agent': env.GEOCODER_USER_AGENT, 'Accept-Language': 'en' },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) throw unavailable();
    value = (await res.json()) as T;
  } catch {
    throw unavailable();
  }
  if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value as string);
  cache.set(cacheKey, { expires: Date.now() + CACHE_TTL_MS, value });
  return value;
}

export const geocoder = {
  async search(query: string): Promise<Place[]> {
    const params: Record<string, string> = { format: 'jsonv2', q: query, limit: '5', addressdetails: '1' };
    if (env.GEOCODER_COUNTRY_CODES) params.countrycodes = env.GEOCODER_COUNTRY_CODES;
    const rows = await call<NominatimPlace[]>(`s:${query.toLowerCase()}`, '/search', params);
    try {
      const seen = new Set<string>();
      const places: Place[] = [];
      for (const row of rows) {
        const place = toPlace(row);
        const key = `${place.lat},${place.lng}`;
        if (!seen.has(key)) {
          seen.add(key);
          places.push(place);
        }
      }
      return places;
    } catch {
      throw unavailable();
    }
  },

  async reverse(lat: number, lng: number): Promise<Place | null> {
    const row = await call<NominatimPlace & { error?: string }>(
      `r:${lat.toFixed(4)},${lng.toFixed(4)}`,
      '/reverse',
      { format: 'jsonv2', lat: String(lat), lon: String(lng), zoom: '16', addressdetails: '1' },
    );
    if (!row || row.error || !row.display_name) return null;
    try {
      // A rounded cache key may be shared by nearby points; keep the requested coordinates.
      return toPlace(row, lat, lng);
    } catch {
      throw unavailable();
    }
  },
};
