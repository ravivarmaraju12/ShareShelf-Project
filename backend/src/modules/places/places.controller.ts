import { asyncHandler } from '../../common/asyncHandler';
import { placesService } from './places.service';

export const searchPlaces = asyncHandler(async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json(await placesService.search(req.user!.id, req.body.q));
});

export const reversePlace = asyncHandler(async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json(await placesService.reverse(req.user!.id, req.body.lat, req.body.lng));
});
