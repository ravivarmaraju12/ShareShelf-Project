import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { requireKyc } from '../../middleware/requireKyc';
import { confirmBorrowingReturn, listBorrowings, returnBorrowing } from './borrowings.controller';

const router = Router();

router.use(authenticate, requireKyc);
router.get('/', listBorrowings);
router.patch('/:id/return', returnBorrowing);
router.patch('/:id/confirm-return', confirmBorrowingReturn);

export default router;
