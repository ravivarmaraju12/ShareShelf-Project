import { asyncHandler } from '../../common/asyncHandler';
import { kycService } from './kyc.service';

export const submitKyc = asyncHandler(async (req, res) => {
  const kyc = await kycService.submit(req.user!.id, req.body, req.file);
  res.json({ kyc });
});

export const getKycStatus = asyncHandler(async (req, res) => {
  const kyc = await kycService.getStatus(req.user!.id);
  res.json({ kyc });
});

export const downloadKycDocument = asyncHandler(async (req, res, next) => {
  const { filePath, contentType } = await kycService.getDocument(req.user!.id);

  res.set({
    'Content-Type': contentType,
    'Cache-Control': 'private, no-store',
    'X-Content-Type-Options': 'nosniff',
    'Content-Disposition': 'inline',
  });

  res.sendFile(filePath, { dotfiles: 'allow' }, (err) => {
    if (err && !res.headersSent) next(err);
  });
});