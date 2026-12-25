export const NEARBY_MAX_KM = 5;
export const MODERATE_MAX_KM = 10;
export const EARTH_RADIUS_KM = 6371;

export type DistanceBand = 'NEARBY' | 'MODERATE';

// Straight-line (great-circle) distance. The SQL in discovery uses the same formula.
export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return EARTH_RADIUS_KM * 2 * Math.asin(Math.min(1, Math.sqrt(a)));
}

// Compare at metre precision, so floating point noise such as 5.0000000001
// cannot push an item at exactly 5 km into the wrong band.
const toMetrePrecision = (km: number) => Math.round(km * 1000) / 1000;

// Nearby: up to and including 5 km. Moderate: over 5 km, up to and including 10 km.
// Returns null beyond 10 km (excluded from default results).
export function bandFor(km: number): DistanceBand | null {
  const d = toMetrePrecision(km);
  if (d <= NEARBY_MAX_KM) return 'NEARBY';
  if (d <= MODERATE_MAX_KM) return 'MODERATE';
  return null;
}

// Privacy: a precise distance lets someone find an item's exact spot by searching from
// three places. We show distances rounded UP to the next 0.5 km. Rounding up keeps the
// display consistent with the bands: Nearby never shows more than 5.0 and Moderate never
// shows less than 5.5. Sorting still uses the true distance.
export function distanceForDisplay(km: number): number {
  return Math.ceil(toMetrePrecision(km) * 2) / 2;
}
