import { kycService } from '../kyc/kyc.service';
import { dashboardRepository } from './dashboard.repository';

export const dashboardService = {
  async get(userId: number) {
    const [
      { status }, items, receivedPending, latestReceived, sentPending, latestSent,
      currentBorrowings, latestBorrowing, lending, latestLending,
    ] = await Promise.all([
      kycService.getStatus(userId),
      dashboardRepository.itemCounts(userId),
      dashboardRepository.receivedCount(userId),
      dashboardRepository.latestReceived(userId),
      dashboardRepository.sentCount(userId),
      dashboardRepository.latestSent(userId),
      dashboardRepository.borrowingCount(userId),
      dashboardRepository.latestBorrowing(userId),
      dashboardRepository.lendingCounts(userId),
      dashboardRepository.latestLending(userId),
    ]);
    return {
      kyc: { status },
      items,
      requests_received: { pending: receivedPending, latest: latestReceived },
      requests_sent: { pending: sentPending, latest: latestSent },
      borrowing: { current: currentBorrowings, latest: latestBorrowing },
      lending: { ...lending, latest: latestLending },
    };
  },
};
