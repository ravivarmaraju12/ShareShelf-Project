import { z } from 'zod';
import { ITEM_CONDITIONS, MAX_PRICE_PER_DAY, OWNER_SETTABLE_AVAILABILITY } from '../../common/constants';
import { latitudeSchema, longitudeSchema } from '../../common/coordinates';

export const itemSchema = z.object({
  name: z.string().trim().min(2).max(120),
  category_id: z.coerce.number().int().positive(),
  description: z.string().trim().min(10).max(1000),
  item_condition: z.enum(ITEM_CONDITIONS),
  price_per_day: z
    .union([z.number(), z.string().trim().min(1)])
    .pipe(z.coerce.number<string | number>().min(0).max(MAX_PRICE_PER_DAY))
    .transform((n) => Math.round(n * 100) / 100),
  pickup_latitude: latitudeSchema,
  pickup_longitude: longitudeSchema,
  approximate_location: z.string().trim().min(2).max(150),
});

export const availabilitySchema = z.object({
  availability_status: z.enum(OWNER_SETTABLE_AVAILABILITY),
});

export type ItemInput = z.infer<typeof itemSchema>;
export type OwnerAvailability = z.infer<typeof availabilitySchema>['availability_status'];
