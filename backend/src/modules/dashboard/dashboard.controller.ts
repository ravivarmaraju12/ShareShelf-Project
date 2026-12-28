import { asyncHandler } from '../../common/asyncHandler';
import { dashboardService } from './dashboard.service';

export const getDashboard = asyncHandler(async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json({ dashboard: await dashboardService.get(req.user!.id) });
});
