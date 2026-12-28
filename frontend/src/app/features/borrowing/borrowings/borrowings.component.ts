import { DatePipe } from '@angular/common';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatTabsModule } from '@angular/material/tabs';
import { ActivatedRoute } from '@angular/router';
import { filter, finalize, switchMap } from 'rxjs';
import { BorrowingsService } from '../../../core/borrowing/borrowings.service';
import { ItemsService } from '../../../core/items/items.service';
import { Borrowing } from '../../../core/models/borrowing.model';
import { apiErrorMessage } from '../../../core/utils/api-error';
import { localToday } from '../../../core/utils/local-date';
import { phoneHref } from '../../../core/utils/phone';
import { PricePipe } from '../../../shared/pipes/price.pipe';
import { BorrowingStatusChipComponent } from '../../../shared/components/borrowing-status-chip/borrowing-status-chip.component';
import { ConfirmDialogComponent, ConfirmDialogData } from '../../../shared/components/confirm-dialog/confirm-dialog.component';

function borrowingTab(role: 'borrowed' | 'lent', label: string, empty: string) {
  const rows = signal<Borrowing[]>([]);
  return {
    role,
    label,
    empty,
    rows,
    error: signal<string | null>(null),
    loading: signal(true),
    groups: computed(() => {
      const current: Borrowing[] = [];
      const history: Borrowing[] = [];
      for (const borrowing of rows()) {
        (borrowing.status === 'COMPLETED' ? history : current).push(borrowing);
      }
      return [
        { label: 'Current', rows: current },
        { label: 'History', rows: history },
      ];
    }),
  };
}

type BorrowingTab = ReturnType<typeof borrowingTab>;

@Component({
  selector: 'app-borrowings',
  imports: [DatePipe, MatButtonModule, MatCardModule, MatDialogModule, MatTabsModule, BorrowingStatusChipComponent, PricePipe],
  templateUrl: './borrowings.component.html',
  styleUrls: ['../borrowing-list.scss', './borrowings.component.scss'],
})
export class BorrowingsComponent implements OnInit {
  private readonly api = inject(BorrowingsService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly dialog = inject(MatDialog);

  readonly itemsApi = inject(ItemsService);
  readonly initialTab = inject(ActivatedRoute).snapshot.queryParamMap.get('tab') === 'lent' ? 1 : 0;
  readonly phoneHref = phoneHref;
  readonly busy = signal(false);
  readonly actionError = signal<string | null>(null);
  readonly tabs = [
    borrowingTab('borrowed', 'Borrowed by me', 'You are not borrowing anything right now.'),
    borrowingTab('lent', 'Lent by me', 'You have not lent anything yet.'),
  ];

  ngOnInit(): void {
    for (const tab of this.tabs) this.load(tab);
  }

  isOverdue(borrowing: Borrowing): boolean {
    return borrowing.status === 'ACTIVE' && borrowing.due_date < localToday();
  }

  returnItem(tab: BorrowingTab, borrowing: Borrowing): void {
    const marking = tab.role === 'borrowed';
    if (this.busy() || borrowing.status !== (marking ? 'ACTIVE' : 'RETURN_PENDING')) return;

    const title = marking ? 'Mark as returned' : 'Confirm return';
    const message = marking
      ? `Confirm that you have returned '${borrowing.item.name}' to ${borrowing.owner_name}? The owner will then be asked to confirm.`
      : `Confirm that you have received '${borrowing.item.name}' back? It will become available to other members again.`;

    this.busy.set(true);
    this.dialog.open<ConfirmDialogComponent, ConfirmDialogData, boolean>(ConfirmDialogComponent, {
      data: { title, message, confirmLabel: title },
    }).afterClosed().pipe(
      filter((confirmed) => confirmed === true),
      switchMap(() => {
        this.actionError.set(null);
        return marking ? this.api.markReturned(borrowing.id) : this.api.confirmReturn(borrowing.id);
      }),
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.busy.set(false)),
    ).subscribe({
      next: () => this.load(tab),
      error: (err) => this.actionError.set(apiErrorMessage(err)),
    });
  }

  private load(tab: BorrowingTab): void {
    tab.loading.set(true);
    tab.error.set(null);
    this.api.list(tab.role).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => tab.loading.set(false)),
    ).subscribe({
      next: (rows) => tab.rows.set(rows),
      error: (err) => tab.error.set(apiErrorMessage(err)),
    });
  }
}
