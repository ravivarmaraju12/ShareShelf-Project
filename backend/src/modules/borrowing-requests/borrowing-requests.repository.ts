import { db } from '../../config/db';
import { AVAILABILITY_STATUS, REQUEST_STATUS, RequestStatus } from '../../common/constants';

export interface RequestView {
  id: number;
  status: RequestStatus;
  message: string | null;
  response_note: string | null;
  created_at: Date;
  decided_at: Date | null;
  requested_start_date: string;
  requested_end_date: string;
  item_id: number;
  item_name: string;
  owner_id: number;
  borrower_id: number;
  owner_name: string;
  borrower_name: string;
  borrower_email: string;
  borrower_phone: string | null;
  price_per_day: string | number;
}

export type CreateOutcome =
  | { kind: 'CREATED'; id: number }
  | { kind: 'ITEM_NOT_FOUND' }
  | { kind: 'OWN_ITEM' }
  | { kind: 'ITEM_NOT_AVAILABLE' }
  | { kind: 'DUPLICATE' };

export type ApproveOutcome = 'APPROVED' | 'NOT_FOUND' | 'NOT_PENDING' | 'ITEM_NOT_AVAILABLE';
export type RejectOutcome = 'REJECTED' | 'NOT_FOUND' | 'NOT_PENDING';

export interface NewRequest {
  itemId: number;
  borrowerId: number;
  startDate: string;
  endDate: string;
  message?: string;
}

// Removed items are included so request history remains readable.
function selectViews() {
  return db('borrowing_requests as r')
    .join('items as i', 'i.id', 'r.item_id')
    .join('users as b', 'b.id', 'r.borrower_id')
    .join('users as o', 'o.id', 'i.owner_id')
    .leftJoin('kyc_verifications as k', 'k.user_id', 'r.borrower_id')
    .select(
      'r.id',
      'r.status',
      'r.message',
      'r.response_note',
      'r.created_at',
      'r.decided_at',
      db.raw("DATE_FORMAT(r.requested_start_date, '%Y-%m-%d') AS requested_start_date"),
      db.raw("DATE_FORMAT(r.requested_end_date, '%Y-%m-%d') AS requested_end_date"),
      'i.id as item_id',
      'i.name as item_name',
      'i.owner_id as owner_id',
      'r.borrower_id as borrower_id',
      'o.name as owner_name',
      'b.name as borrower_name',
      'b.email as borrower_email',
      'k.phone_number as borrower_phone',
      'r.price_per_day',
    );
}

export const borrowingRequestsRepository = {
  async findViewById(id: number): Promise<RequestView | undefined> {
    return selectViews().where('r.id', id).first();
  },

  async listSent(borrowerId: number, status?: RequestStatus): Promise<RequestView[]> {
    const query = selectViews().where('r.borrower_id', borrowerId);
    if (status) query.where('r.status', status);
    return query.orderBy('r.id', 'desc');
  },

  async listReceived(ownerId: number, status?: RequestStatus): Promise<RequestView[]> {
    const query = selectViews().where('i.owner_id', ownerId);
    if (status) query.where('r.status', status);
    return query.orderBy('r.id', 'desc');
  },

  // The item lock serializes duplicate checks and coordinates creation with approval.
  async create(input: NewRequest): Promise<CreateOutcome> {
    return db.transaction(async (trx) => {
      const item = await trx('items')
        .where({ id: input.itemId })
        .whereNull('deleted_at')
        .forUpdate()
        .first('id', 'owner_id', 'availability_status', 'price_per_day');
      if (!item) return { kind: 'ITEM_NOT_FOUND' };
      if (item.owner_id === input.borrowerId) return { kind: 'OWN_ITEM' };
      if (item.availability_status !== AVAILABILITY_STATUS.AVAILABLE) {
        return { kind: 'ITEM_NOT_AVAILABLE' };
      }

      const duplicate = await trx('borrowing_requests')
        .where({ item_id: input.itemId, borrower_id: input.borrowerId, status: REQUEST_STATUS.PENDING })
        .first('id');
      if (duplicate) return { kind: 'DUPLICATE' };

      const [id] = await trx('borrowing_requests').insert({
        item_id: input.itemId,
        borrower_id: input.borrowerId,
        requested_start_date: input.startDate,
        requested_end_date: input.endDate,
        message: input.message ?? null,
        price_per_day: item.price_per_day,
      });
      return { kind: 'CREATED', id };
    });
  },

  async approve(requestId: number, ownerId: number): Promise<ApproveOutcome> {
    return db.transaction(async (trx) => {
      const ref = await trx('borrowing_requests').where({ id: requestId }).first('item_id');
      if (!ref) return 'NOT_FOUND';

      const item = await trx('items')
        .where({ id: ref.item_id })
        .whereNull('deleted_at')
        .forUpdate()
        .first('id', 'owner_id', 'availability_status');
      if (!item || item.owner_id !== ownerId) return 'NOT_FOUND';

      const request = await trx('borrowing_requests')
        .where({ id: requestId })
        .forUpdate()
        .first(
          'id',
          'status',
          'borrower_id',
          trx.raw("DATE_FORMAT(requested_start_date, '%Y-%m-%d') AS start_date"),
          trx.raw("DATE_FORMAT(requested_end_date, '%Y-%m-%d') AS end_date"),
        );
      if (!request) return 'NOT_FOUND';
      if (request.status !== REQUEST_STATUS.PENDING) return 'NOT_PENDING';
      if (item.availability_status !== AVAILABILITY_STATUS.AVAILABLE) return 'ITEM_NOT_AVAILABLE';

      await trx('borrowing_requests')
        .where({ id: requestId })
        .update({ status: REQUEST_STATUS.APPROVED, decided_at: trx.fn.now() });

      await trx('items')
        .where({ id: item.id })
        .update({ availability_status: AVAILABILITY_STATUS.BORROWED });

      await trx('borrowings').insert({
        request_id: requestId,
        item_id: item.id,
        owner_id: ownerId,
        borrower_id: request.borrower_id,
        start_date: request.start_date,
        due_date: request.end_date,
      });

      await trx('borrowing_requests')
        .where({ item_id: item.id, status: REQUEST_STATUS.PENDING })
        .whereNot({ id: requestId })
        .update({
          status: REQUEST_STATUS.REJECTED,
          response_note: 'The item was lent to another member',
          decided_at: trx.fn.now(),
        });

      return 'APPROVED';
    });
  },

  // Read the owner without locking the item after locking the request.
  async reject(requestId: number, ownerId: number, note?: string): Promise<RejectOutcome> {
    return db.transaction(async (trx) => {
      const request = await trx('borrowing_requests')
        .where({ id: requestId })
        .forUpdate()
        .first('status', 'item_id');
      if (!request) return 'NOT_FOUND';

      const item = await trx('items').where({ id: request.item_id }).first('owner_id');
      if (!item || item.owner_id !== ownerId) return 'NOT_FOUND';
      if (request.status !== REQUEST_STATUS.PENDING) return 'NOT_PENDING';

      await trx('borrowing_requests')
        .where({ id: requestId })
        .update({
          status: REQUEST_STATUS.REJECTED,
          response_note: note ?? null,
          decided_at: trx.fn.now(),
        });
      return 'REJECTED';
    });
  },

  async cancel(requestId: number, borrowerId: number): Promise<number> {
    return db('borrowing_requests')
      .where({ id: requestId, borrower_id: borrowerId, status: REQUEST_STATUS.PENDING })
      .update({ status: REQUEST_STATUS.CANCELLED, decided_at: db.fn.now() });
  },

  async rejectPendingForItem(itemId: number, note: string): Promise<void> {
    await db('borrowing_requests')
      .where({ item_id: itemId, status: REQUEST_STATUS.PENDING })
      .update({ status: REQUEST_STATUS.REJECTED, response_note: note, decided_at: db.fn.now() });
  },
};
