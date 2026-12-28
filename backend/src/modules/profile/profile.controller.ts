import { asyncHandler } from '../../common/asyncHandler';
import { profileService } from './profile.service';

export const getProfile = asyncHandler(async (req, res) => {
  res.json({ profile: await profileService.get(req.user!.id) });
});

export const updateProfile = asyncHandler(async (req, res) => {
  res.json({ profile: await profileService.updateDetails(req.user!.id, req.body) });
});

export const updateProfileLocation = asyncHandler(async (req, res) => {
  res.json({ profile: await profileService.updateLocation(req.user!.id, req.body) });
});
