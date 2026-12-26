import { AVAILABILITY_STATUS, BORROWING_STATUS, REQUEST_STATUS, type AvailabilityStatus, type BorrowingStatus } from '../../common/constants';
import { db } from '../../config/db';

const latestLimit = 5;
const currentStatuses = [BORROWING_STATUS.ACTIVE, BORROWING_STATUS.RETURN_PENDING];

function received(userId: number) {
  return db('borrowing_requests as r')
    .join('items as i', 'i.id', 'r.item_id')
    .where('i.owner_id', userId)
    .where('r.status', REQUEST_STATUS.PENDING);
}

function sent(userId: number) {
  return db('borrowing_requests as r').where('r.borrower_id', userId);
}

function current(userId: number, role: 'borrower' | 'owner') {
  return db('borrowings as w')
    .where(role === 'borrower' ? 'w.borrower_id' : 'w.owner_id', userId)
    .whereIn('w.status', currentStatuses);
}

function requestDates() {
  return [
    db.raw("DATE_FORMAT(r.requested_start_date, '%Y-%m-%d') AS requested_start_date"),
    db.raw("DATE_FORMAT(r.requested_end_date, '%Y-%m-%d') AS requested_end_date"),
  ];
}

function latestLoans(userId: number, role: 'borrower' | 'owner') {
  return current(userId, role)
    .join('items as i', 'i.id', 'w.item_id')
    .select(
      'w.id', 'w.status', 'i.name as item_name',
      db.raw("DATE_FORMAT(w.start_date, '%Y-%m-%d') AS start_date"),
      db.raw("DATE_FORMAT(w.due_date, '%Y-%m-%d') AS due_date"),
    )
    .orderBy('w.due_date', 'asc')
    .orderBy('w.id', 'asc')
    .limit(latestLimit);
}

export const dashboardRepository = {
  async itemCounts(userId: number) {
    const rows = await db('items')
      .where('owner_id', userId)
      .whereNull('deleted_at')
      .select('availability_status')
      .count<{ availability_status: AvailabilityStatus; count: string | number }[]>({ count: '*' })
      .groupBy('availability_status');
    const counts = new Map(rows.map((row) => [row.availability_status, Number(row.count)]));
    const available = counts.get(AVAILABILITY_STATUS.AVAILABLE) ?? 0;
    const unavailable = counts.get(AVAILABILITY_STATUS.UNAVAILABLE) ?? 0;
    const borrowed = counts.get(AVAILABILITY_STATUS.BORROWED) ?? 0;
    return { total: available + unavailable + borrowed, available, unavailable, borrowed };
  },

  async receivedCount(userId: number) {
    const [{ count }] = await received(userId).count({ count: '*' });
    return Number(count);
  },

  latestReceived(userId: number) {
    return received(userId)
      .join('users as b', 'b.id', 'r.borrower_id')
      .select('r.id', 'i.name as item_name', 'b.name as borrower_name', ...requestDates(), 'r.created_at')
      .orderBy('r.created_at', 'desc')
      .orderBy('r.id', 'desc')
      .limit(latestLimit);
  },

  async sentCount(userId: number) {
    const [{ count }] = await sent(userId).where('r.status', REQUEST_STATUS.PENDING).count({ count: '*' });
    return Number(count);
  },

  latestSent(userId: number) {
    return sent(userId)
      .join('items as i', 'i.id', 'r.item_id')
      .join('users as o', 'o.id', 'i.owner_id')
      .select('r.id', 'r.status', 'i.name as item_name', 'o.name as owner_name', ...requestDates())
      .orderBy('r.created_at', 'desc')
      .orderBy('r.id', 'desc')
      .limit(latestLimit);
  },

  async borrowingCount(userId: number) {
    const [{ count }] = await current(userId, 'borrower').count({ count: '*' });
    return Number(count);
  },

  latestBorrowing(userId: number) {
    return latestLoans(userId, 'borrower')
      .join('users as o', 'o.id', 'w.owner_id')
      .select('o.name as owner_name');
  },

  async lendingCounts(userId: number) {
    const rows = await current(userId, 'owner')
      .select('w.status')
      .count<{ status: BorrowingStatus; count: string | number }[]>({ count: '*' })
      .groupBy('w.status');
    const awaiting_confirmation = Number(
      rows.find(({ status }) => status === BORROWING_STATUS.RETURN_PENDING)?.count ?? 0,
    );
    return { current: rows.reduce((total, row) => total + Number(row.count), 0), awaiting_confirmation };
  },

  latestLending(userId: number) {
    return latestLoans(userId, 'owner')
      .join('users as b', 'b.id', 'w.borrower_id')
      .select('b.name as borrower_name');
  },
};
