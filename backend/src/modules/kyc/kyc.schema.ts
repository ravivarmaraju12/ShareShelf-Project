import { z } from 'zod';
import { IDENTITY_TYPES } from '../../common/constants';

export const kycSchema = z.object({
  full_name: z.string().trim().min(2).max(100),
  phone_number: z
    .string({ error: 'Enter a valid phone number' })
    .trim()
    .regex(/^\+?[0-9\s\-()]{7,20}$/, 'Enter a valid phone number')
    .max(20, 'Enter a valid phone number'),
  identity_type: z.enum(IDENTITY_TYPES),
});

export type KycInput = z.infer<typeof kycSchema>;