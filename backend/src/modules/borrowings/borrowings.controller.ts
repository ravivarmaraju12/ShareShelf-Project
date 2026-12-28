import { z } from 'zod';
import { asyncHandler } from '../../common/asyncHandler';
import { parseId } from '../../common/params';
import { borrowingsService } from './borrowings.service';

const listQuerySchema = z.object({
  role: z.enum(['borrowed', 'lent']).default('borrowed'),
});

export const listBorrowings = asyncHandler(async (req, res) => {
  const { role } = listQuerySchema.parse(req.query);
  res.json({ borrowings: await borrowingsService.list(req.user!.id, role) });
});

export const returnBorrowing = asyncHandler(async (req, res) => {
  const borrowing = await borrowingsService.markReturned(parseId(req.params.id), req.user!.id);
  res.json({ borrowing });
});

export const confirmBorrowingReturn = asyncHandler(async (req, res) => {
  const borrowing = await borrowingsService.confirmReturn(parseId(req.params.id), req.user!.id);
  res.json({ borrowing });
});
