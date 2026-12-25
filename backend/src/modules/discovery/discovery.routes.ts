import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { requireKyc } from '../../middleware/requireKyc';
import { validate } from '../../middleware/validate';
import { getItemDetail, listCategories, searchItems } from './discovery.controller';
import { searchSchema } from './discovery.schema';

const router = Router();

router.use(authenticate, requireKyc);

router.post('/items/search', validate(searchSchema), searchItems);
router.get('/categories', listCategories);
router.get('/items/:id', getItemDetail);

export default router;
