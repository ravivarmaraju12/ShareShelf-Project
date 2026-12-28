import { Component, computed, input } from '@angular/core';
import { BorrowingStatus, RequestStatus } from '../../../core/models/borrowing.model';

const APPEARANCE: Record<RequestStatus | BorrowingStatus, { label: string; tone: string }> = {
  PENDING: { label: 'Pending', tone: 'waiting' },
  APPROVED: { label: 'Approved', tone: 'positive' },
  REJECTED: { label: 'Rejected', tone: 'negative' },
  CANCELLED: { label: 'Cancelled', tone: 'neutral' },
  ACTIVE: { label: 'Active', tone: 'positive' },
  RETURN_PENDING: { label: 'Return pending', tone: 'waiting' },
  COMPLETED: { label: 'Completed', tone: 'positive' },
};

@Component({
  selector: 'app-borrowing-status-chip',
  templateUrl: './borrowing-status-chip.component.html',
  styleUrls: ['./borrowing-status-chip.component.scss'],
})
export class BorrowingStatusChipComponent {
  readonly status = input.required<RequestStatus | BorrowingStatus>();
  readonly appearance = computed(() => APPEARANCE[this.status()]);
}
