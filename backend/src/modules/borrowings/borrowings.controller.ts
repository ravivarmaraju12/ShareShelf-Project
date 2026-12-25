import { z } from 'zod';
import { asyncHandler } from '../../common/asyncHandler';
import { borrowingsService } from './borrowings.service';

const listQuerySchema = z.object({
  role: z.enum(['borrowed', 'lent']).default('borrowed'),
});

export const listBorrowings = asyncHandler(async (req, res) => {
  const { role } = listQuerySchema.parse(req.query);
  res.json({ borrowings: await borrowingsService.list(req.user!.id, role) });
});
