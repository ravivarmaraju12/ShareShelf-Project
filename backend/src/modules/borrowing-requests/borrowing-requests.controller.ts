import { asyncHandler } from '../../common/asyncHandler';
import { parseId } from '../../common/params';
import { borrowingRequestsService } from './borrowing-requests.service';
import { listRequestsQuerySchema } from './borrowing-requests.schema';

export const createRequest = asyncHandler(async (req, res) => {
  const request = await borrowingRequestsService.create(req.user!.id, req.body);
  res.status(201).json({ request });
});

export const listSentRequests = asyncHandler(async (req, res) => {
  const { status } = listRequestsQuerySchema.parse(req.query);
  res.json({ requests: await borrowingRequestsService.listSent(req.user!.id, status) });
});

export const listReceivedRequests = asyncHandler(async (req, res) => {
  const { status } = listRequestsQuerySchema.parse(req.query);
  res.json({ requests: await borrowingRequestsService.listReceived(req.user!.id, status) });
});

export const approveRequest = asyncHandler(async (req, res) => {
  const request = await borrowingRequestsService.approve(parseId(req.params.id), req.user!.id);
  res.json({ request });
});

export const rejectRequest = asyncHandler(async (req, res) => {
  const request = await borrowingRequestsService.reject(
    parseId(req.params.id),
    req.user!.id,
    req.body?.note,
  );
  res.json({ request });
});

export const cancelRequest = asyncHandler(async (req, res) => {
  const request = await borrowingRequestsService.cancel(parseId(req.params.id), req.user!.id);
  res.json({ request });
});
