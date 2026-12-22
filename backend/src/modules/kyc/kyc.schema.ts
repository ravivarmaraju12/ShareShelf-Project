import { z } from 'zod';
import { IDENTITY_TYPES } from '../../common/constants';

export const kycSchema = z.object({
  full_name: z.string().trim().min(2).max(100),
  phone_number: z
    .string()
    .trim()
    .min(7)
    .max(20)
    .regex(/^[0-9+()\-\s]+$/, 'Invalid phone number'),
  identity_type: z.enum(IDENTITY_TYPES),
});

export type KycInput = z.infer<typeof kycSchema>;