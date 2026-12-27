import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { validate } from '../../middleware/validate';
import { reversePlace, searchPlaces } from './places.controller';
import { reversePlaceSchema, searchPlacesSchema } from './places.schema';

const router = Router();
router.use(authenticate);
router.post('/search', validate(searchPlacesSchema), searchPlaces);
router.post('/reverse', validate(reversePlaceSchema), reversePlace);

export default router;
