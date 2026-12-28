import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { listCategories } from './categories.controller';

const router = Router();

router.use(authenticate);
router.get('/', listCategories);

export default router;
