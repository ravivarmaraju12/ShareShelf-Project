import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { validate } from '../../middleware/validate';
import { uploadKycDocument } from '../../middleware/upload';
import { kycSchema } from './kyc.schema';
import { submitKyc, getKycStatus, downloadKycDocument } from './kyc.controller';

const router = Router();

router.use(authenticate);

router.post('/', uploadKycDocument, validate(kycSchema), submitKyc);
router.get('/status', getKycStatus);
router.get('/document', downloadKycDocument);

export default router;