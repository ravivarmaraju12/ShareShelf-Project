import { z } from 'zod';
import { registerSchema } from '../auth/auth.schema';

export const profileDetailsSchema = z.object({
  name: registerSchema.shape.name,
  phone: z.string().trim().refine((value) => value === '' || /^\+?[0-9\s\-()]{7,20}$/.test(value) && value.length <= 20)
    .optional().transform((value) => value || null),
});

export type ProfileDetails = z.infer<typeof profileDetailsSchema>;
