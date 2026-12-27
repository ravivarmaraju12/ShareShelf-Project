import { z } from 'zod';
import { coordinatesSchema } from '../../common/coordinates';
import { registerSchema } from '../auth/auth.schema';

export const profileDetailsSchema = z.object({
  name: registerSchema.shape.name,
});

export type ProfileDetails = z.infer<typeof profileDetailsSchema>;

export const profileLocationSchema = coordinatesSchema.extend({
  label: z.string().trim().max(150).optional().transform((label) => label || null),
});

export type ProfileLocation = z.infer<typeof profileLocationSchema>;
