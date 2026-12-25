import { db } from '../../config/db';
import { BorrowingStatus } from '../../common/constants';

export interface BorrowingView {
  id: number;
  status: BorrowingStatus;
  start_date: string;
  due_date: string;
  returned_at: Date | null;
  created_at: Date;
  item_id: number;
  item_name: string;
  owner_name: string;
  borrower_name: string;
  borrower_email: string;
}

export const borrowingsRepository = {
  async listFor(userId: number, role: 'borrowed' | 'lent'): Promise<BorrowingView[]> {
    const rows = await db('borrowings as w')
      .join('items as i', 'i.id', 'w.item_id')
      .join('users as o', 'o.id', 'w.owner_id')
      .join('users as b', 'b.id', 'w.borrower_id')
      .where(role === 'borrowed' ? 'w.borrower_id' : 'w.owner_id', userId)
      .select(
        'w.id',
        'w.status',
        db.raw("DATE_FORMAT(w.start_date, '%Y-%m-%d') AS start_date"),
        db.raw("DATE_FORMAT(w.due_date, '%Y-%m-%d') AS due_date"),
        'w.returned_at',
        'w.created_at',
        'i.id as item_id',
        'i.name as item_name',
        'o.name as owner_name',
        'b.name as borrower_name',
        'b.email as borrower_email',
      )
      .orderBy('w.id', 'desc');
    return rows;
  },
};
