import { TooManyRequests } from '../../common/errors';
import { geocoder } from './geocoder.client';

const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 20;
const calls = new Map<number, number[]>();

function checkLimit(userId: number): void {
  const now = Date.now();
  const recent = (calls.get(userId) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_PER_WINDOW) {
    calls.set(userId, recent);
    throw TooManyRequests('Too many place searches, please wait a minute', 'RATE_LIMITED');
  }
  recent.push(now);
  calls.set(userId, recent);
}

export const placesService = {
  async search(userId: number, q: string) {
    checkLimit(userId);
    return { places: await geocoder.search(q) };
  },
  async reverse(userId: number, lat: number, lng: number) {
    checkLimit(userId);
    return { place: await geocoder.reverse(lat, lng) };
  },
};
