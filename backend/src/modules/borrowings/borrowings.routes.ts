import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { requireKyc } from '../../middleware/requireKyc';
import { listBorrowings } from './borrowings.controller';

const router = Router();

router.use(authenticate, requireKyc);
router.get('/', listBorrowings);

export default router;
