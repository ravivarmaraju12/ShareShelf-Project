import { z } from 'zod';
import { registerSchema } from '../auth/auth.schema';

export const profileDetailsSchema = z.object({
  name: registerSchema.shape.name,
});

export type ProfileDetails = z.infer<typeof profileDetailsSchema>;
