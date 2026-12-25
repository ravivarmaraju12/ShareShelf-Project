import { Router } from 'express';
import { coordinatesSchema } from '../../common/coordinates';
import { authenticate } from '../../middleware/authenticate';
import { validate } from '../../middleware/validate';
import { getProfile, updateProfile, updateProfileLocation } from './profile.controller';
import { profileDetailsSchema } from './profile.schema';

const router = Router();
router.use(authenticate, (_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  next();
});
router.get('/', getProfile);
router.put('/', validate(profileDetailsSchema), updateProfile);
router.put('/location', validate(coordinatesSchema), updateProfileLocation);

export default router;
