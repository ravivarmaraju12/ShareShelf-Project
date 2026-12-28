import { asyncHandler } from '../../common/asyncHandler';
import { parseId } from '../../common/params';
import { discoveryService } from './discovery.service';

export const searchItems = asyncHandler(async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json(await discoveryService.search(req.user!.id, req.body));
});

export const listCategories = asyncHandler(async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json({ categories: await discoveryService.categories(req.user!.id) });
});

export const getItemDetail = asyncHandler(async (req, res) => {
  const item = await discoveryService.getDetail(parseId(req.params.id), req.user!.id);
  res.json({ item });
});
