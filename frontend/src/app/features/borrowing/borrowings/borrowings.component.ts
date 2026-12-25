import { DatePipe } from '@angular/common';
import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatCardModule } from '@angular/material/card';
import { MatTabsModule } from '@angular/material/tabs';
import { finalize } from 'rxjs';
import { BorrowingsService } from '../../../core/borrowing/borrowings.service';
import { ItemsService } from '../../../core/items/items.service';
import { Borrowing } from '../../../core/models/borrowing.model';
import { apiErrorMessage } from '../../../core/utils/api-error';
import { localToday } from '../../../core/utils/local-date';
import { BorrowingStatusChipComponent } from '../../../shared/components/borrowing-status-chip/borrowing-status-chip.component';

@Component({
  selector: 'app-borrowings',
  imports: [DatePipe, MatCardModule, MatTabsModule, BorrowingStatusChipComponent],
  templateUrl: './borrowings.component.html',
  styleUrls: ['../borrowing-list.scss', './borrowings.component.scss'],
})
export class BorrowingsComponent implements OnInit {
  private readonly api = inject(BorrowingsService);
  private readonly destroyRef = inject(DestroyRef);

  readonly itemsApi = inject(ItemsService);
  readonly tabs = [
    {
      label: 'Borrowed by me',
      role: 'borrowed',
      empty: 'You are not borrowing anything right now.',
      rows: signal<Borrowing[]>([]),
      error: signal<string | null>(null),
      loading: signal(true),
    },
    {
      label: 'Lent by me',
      role: 'lent',
      empty: 'You have not lent anything yet.',
      rows: signal<Borrowing[]>([]),
      error: signal<string | null>(null),
      loading: signal(true),
    },
  ] as const;

  ngOnInit(): void {
    for (const tab of this.tabs) {
      this.api.list(tab.role).pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => tab.loading.set(false)),
      ).subscribe({
        next: (rows) => tab.rows.set(rows),
        error: (err) => tab.error.set(apiErrorMessage(err)),
      });
    }
  }

  isOverdue(borrowing: Borrowing): boolean {
    return borrowing.status === 'ACTIVE' && borrowing.due_date < localToday();
  }
}
