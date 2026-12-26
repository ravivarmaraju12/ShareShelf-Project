export type RequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';
export type BorrowingStatus = 'ACTIVE' | 'RETURN_PENDING' | 'COMPLETED';

export interface RequestItemSummary {
  id: number;
  name: string;
  thumbnail_url: string | null;
}

export interface BorrowingRequest {
  id: number;
  status: RequestStatus;
  requested_start_date: string;
  requested_end_date: string;
  message: string | null;
  response_note: string | null;
  created_at: string;
  decided_at: string | null;
  item: RequestItemSummary;
  owner_name: string;
  borrower_name: string;
  borrower_email?: string;
  borrower_phone?: string | null;
  price_per_day: number;
}

export interface Borrowing {
  id: number;
  status: BorrowingStatus;
  start_date: string;
  due_date: string;
  returned_at: string | null;
  created_at: string;
  item: RequestItemSummary;
  owner_name: string;
  borrower_name: string;
  borrower_email?: string;
  borrower_phone?: string | null;
  price_per_day: number;
}

export interface NewBorrowingRequest {
  item_id: number;
  requested_start_date: string;
  requested_end_date: string;
  message?: string;
}

export const MAX_REQUEST_MESSAGE = 500;
export const MAX_RESPONSE_NOTE = 255;
