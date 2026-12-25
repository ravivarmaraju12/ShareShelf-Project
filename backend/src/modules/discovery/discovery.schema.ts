import { z } from 'zod';
import { coordinatesSchema } from '../../common/coordinates';

export const DISCOVERY_BAND_FILTERS = ['ALL', 'NEARBY', 'MODERATE'] as const;

export const searchSchema = coordinatesSchema.extend({
  category_id: z.coerce.number().int().positive().optional(),
  q: z.string().trim().min(1).max(100).optional(),
  band: z.enum(DISCOVERY_BAND_FILTERS).default('ALL'),
  page: z.coerce.number().int().min(1).default(1),
  page_size: z.coerce.number().int().min(1).max(50).default(20),
});

export type SearchInput = z.infer<typeof searchSchema>;
