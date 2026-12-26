import { BorrowingStatus, RequestStatus } from './borrowing.model';
import { KycStatusValue } from './kyc.model';

interface RequestSummary {
  id: number;
  item_name: string;
  requested_start_date: string;
  requested_end_date: string;
}

interface LoanSummary {
  id: number;
  status: Extract<BorrowingStatus, 'ACTIVE' | 'RETURN_PENDING'>;
  item_name: string;
  start_date: string;
  due_date: string;
}

export interface Dashboard {
  kyc: { status: KycStatusValue };
  items: { total: number; available: number; unavailable: number; borrowed: number };
  requests_received: {
    pending: number;
    latest: (RequestSummary & { borrower_name: string; created_at: string })[];
  };
  requests_sent: {
    pending: number;
    latest: (RequestSummary & { status: RequestStatus; owner_name: string })[];
  };
  borrowing: {
    current: number;
    latest: (LoanSummary & { owner_name: string })[];
  };
  lending: {
    current: number;
    awaiting_confirmation: number;
    latest: (LoanSummary & { borrower_name: string })[];
  };
}
