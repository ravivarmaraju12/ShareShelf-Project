import { z } from 'zod';
import { MAX_REQUEST_MESSAGE, MAX_RESPONSE_NOTE, REQUEST_STATUSES } from '../../common/constants';

// A real calendar date written as YYYY-MM-DD.
const isoDate = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use the format YYYY-MM-DD')
  .refine((value) => {
    const d = new Date(value + 'T00:00:00Z');
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
  }, 'Not a real date');

const optionalText = (max: number) =>
  z.string().trim().max(max).optional().transform((value) => (value === '' ? undefined : value));

export const createRequestSchema = z
  .object({
    item_id: z.coerce.number().int().positive(),
    requested_start_date: isoDate,
    requested_end_date: isoDate,
    message: optionalText(MAX_REQUEST_MESSAGE),
  })
  .superRefine((value, ctx) => {
    if (value.requested_start_date > value.requested_end_date) {
      ctx.addIssue({
        code: 'custom',
        path: ['requested_end_date'],
        message: 'The end date must not be before the start date',
      });
    }
    // A member's local date can be a day behind the server's UTC date.
    const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
    if (value.requested_start_date < yesterday) {
      ctx.addIssue({
        code: 'custom',
        path: ['requested_start_date'],
        message: 'The start date must not be in the past',
      });
    }
  });

export const rejectSchema = z.object({
  note: optionalText(MAX_RESPONSE_NOTE),
});

export const listRequestsQuerySchema = z.object({
  status: z.enum(REQUEST_STATUSES).optional(),
});

export type CreateRequestInput = z.infer<typeof createRequestSchema>;
