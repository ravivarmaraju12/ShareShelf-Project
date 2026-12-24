import { asyncHandler } from '../../common/asyncHandler';
import { categoriesService } from './categories.service';

export const listCategories = asyncHandler(async (_req, res) => {
  const categories = await categoriesService.list();
  res.json({ categories });
});
