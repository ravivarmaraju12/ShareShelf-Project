import { asyncHandler } from '../common/asyncHandler';
import { AppError } from '../common/errors';
import { KYC_STATUS } from '../common/constants';
import { kycRepository } from '../modules/kyc/kyc.repository';

export const requireKyc = asyncHandler(async (req, _res, next) => {
  const kyc = await kycRepository.findByUserId(req.user!.id);
  if (kyc?.status !== KYC_STATUS.VERIFIED) {
    throw new AppError(
      403,
      'Complete your KYC submission to use borrowing features',
      'KYC_REQUIRED',
    );
  }
  next();
});