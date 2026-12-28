import { z } from 'zod';
import { coordinatesSchema } from '../../common/coordinates';

export const searchPlacesSchema = z.object({ q: z.string().trim().min(3).max(100) });
export const reversePlaceSchema = coordinatesSchema;
