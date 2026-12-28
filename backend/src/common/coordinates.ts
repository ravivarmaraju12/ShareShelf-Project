import { z } from 'zod';

// DECIMAL(9,6) stores 6 decimal places, so we round to 6 here.
const SCALE = 1_000_000;

const coordinate = (min: number, max: number) =>
  z
    .union([z.number(), z.string().trim().min(1)])
    .pipe(z.coerce.number<string | number>().min(min).max(max))
    .transform((n) => Math.round(n * SCALE) / SCALE);

export const latitudeSchema = coordinate(-90, 90);
export const longitudeSchema = coordinate(-180, 180);

export const coordinatesSchema = z.object({
  lat: latitudeSchema,
  lng: longitudeSchema,
});

export type Coordinates = z.infer<typeof coordinatesSchema>;
