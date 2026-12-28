import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { requireKyc } from '../../middleware/requireKyc';
import { validate } from '../../middleware/validate';
import { createRequestSchema, rejectSchema } from './borrowing-requests.schema';
import {
  approveRequest,
  cancelRequest,
  createRequest,
  listReceivedRequests,
  listSentRequests,
  rejectRequest,
} from './borrowing-requests.controller';

const router = Router();

router.use(authenticate, requireKyc);

router.post('/', validate(createRequestSchema), createRequest);
router.get('/sent', listSentRequests);
router.get('/received', listReceivedRequests);
router.patch('/:id/approve', approveRequest);
router.patch('/:id/reject', validate(rejectSchema), rejectRequest);
router.patch('/:id/cancel', cancelRequest);

export default router;
