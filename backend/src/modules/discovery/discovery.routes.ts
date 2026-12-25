import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { requireKyc } from '../../middleware/requireKyc';
import { validate } from '../../middleware/validate';
import { getItemDetail, searchItems } from './discovery.controller';
import { searchSchema } from './discovery.schema';

const router = Router();

router.use(authenticate, requireKyc);

router.post('/items/search', validate(searchSchema), searchItems);
router.get('/items/:id', getItemDetail);

export default router;
