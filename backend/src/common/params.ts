import { z } from 'zod';

const idSchema = z.coerce.number().int().positive();

// Throws a ZodError (answered as 400 VALIDATION_ERROR) for anything that is not a positive integer.
export const parseId = (value: unknown): number => idSchema.parse(value);
