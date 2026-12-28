import { db } from '../../config/db';
import { AVAILABILITY_STATUS, BorrowingStatus } from '../../common/constants';

export interface BorrowingView {
  id: number;
  status: BorrowingStatus;
  start_date: string;
  due_date: string;
  returned_at: Date | null;
  created_at: Date;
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

export type ConfirmOutcome = 'OK' | 'NOT_FOUND' | 'NOT_RETURNED' | 'ALREADY_COMPLETED';

function selectViews() {
  return db('borrowings as w')
    .join('items as i', 'i.id', 'w.item_id')
    .join('borrowing_requests as r', 'r.id', 'w.request_id')
    .join('users as o', 'o.id', 'w.owner_id')
    .join('users as b', 'b.id', 'w.borrower_id')
    .leftJoin('kyc_verifications as k', 'k.user_id', 'w.borrower_id')
    .select(
      'w.id',
      'w.status',
      db.raw("DATE_FORMAT(w.start_date, '%Y-%m-%d') AS start_date"),
      db.raw("DATE_FORMAT(w.due_date, '%Y-%m-%d') AS due_date"),
      'w.returned_at',
      'w.created_at',
      'i.id as item_id',
      'i.name as item_name',
      'i.owner_id',
      'w.borrower_id',
      'o.name as owner_name',
      'b.name as borrower_name',
      'b.email as borrower_email',
      'k.phone_number as borrower_phone',
      'r.price_per_day',
    );
}

export const borrowingsRepository = {
  async listFor(userId: number, role: 'borrowed' | 'lent'): Promise<BorrowingView[]> {
    return selectViews()
      .where(role === 'borrowed' ? 'w.borrower_id' : 'w.owner_id', userId)
      .orderBy('w.id', 'desc');
  },

  async findViewById(id: number): Promise<BorrowingView | undefined> {
    return selectViews().where('w.id', id).first();
  },

  async markReturned(id: number, borrowerId: number): Promise<number> {
    return db('borrowings')
      .where({ id, borrower_id: borrowerId, status: 'ACTIVE' })
      .update({ status: 'RETURN_PENDING', returned_at: db.fn.now() });
  },

  async confirmReturn(id: number, ownerId: number): Promise<ConfirmOutcome> {
    return db.transaction(async (trx) => {
      const ref = await trx('borrowings').where({ id }).first('item_id');
      if (!ref) return 'NOT_FOUND';

      // Approval also locks the item first.
      const item = await trx('items').where({ id: ref.item_id }).forUpdate().first('id', 'owner_id');
      const borrowing = await trx('borrowings').where({ id }).forUpdate().first('status', 'owner_id');
      if (!item || !borrowing || item.owner_id !== ownerId || borrowing.owner_id !== ownerId) {
        return 'NOT_FOUND';
      }
      if (borrowing.status === 'COMPLETED') return 'ALREADY_COMPLETED';
      if (borrowing.status !== 'RETURN_PENDING') return 'NOT_RETURNED';

      await trx('borrowings').where({ id }).update({ status: 'COMPLETED' });
      await trx('items')
        .where({ id: item.id, availability_status: AVAILABILITY_STATUS.BORROWED })
        .update({ availability_status: AVAILABILITY_STATUS.AVAILABLE });

      return 'OK';
    });
  },
};
