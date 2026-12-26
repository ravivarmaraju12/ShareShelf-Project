import { DatePipe, NgTemplateOutlet } from '@angular/common';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog } from '@angular/material/dialog';
import { MatTabsModule } from '@angular/material/tabs';
import { Observable, catchError, finalize, forkJoin, map, of, switchMap } from 'rxjs';
import { BorrowingRequestsService } from '../../../core/borrowing/borrowing-requests.service';
import { ItemsService } from '../../../core/items/items.service';
import { BorrowingRequest } from '../../../core/models/borrowing.model';
import { apiErrorMessage } from '../../../core/utils/api-error';
import { phoneHref } from '../../../core/utils/phone';
import { PricePipe } from '../../../shared/pipes/price.pipe';
import { BorrowingStatusChipComponent } from '../../../shared/components/borrowing-status-chip/borrowing-status-chip.component';
import { ConfirmDialogComponent, ConfirmDialogData } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { RejectDialogComponent, RejectDialogResult } from '../reject-dialog/reject-dialog.component';

@Component({
  selector: 'app-requests',
  imports: [DatePipe, NgTemplateOutlet, RouterLink, MatButtonModule, MatCardModule, MatTabsModule, BorrowingStatusChipComponent, PricePipe],
  templateUrl: './requests.component.html',
  styleUrls: ['../borrowing-list.scss', './requests.component.scss'],
})
export class RequestsComponent implements OnInit {
  readonly initialTab = inject(ActivatedRoute).snapshot.queryParamMap.get('tab') === 'received' ? 1 : 0;
  readonly phoneHref = phoneHref;
  private readonly api = inject(BorrowingRequestsService);
  private readonly dialog = inject(MatDialog);
  private readonly destroyRef = inject(DestroyRef);

  readonly itemsApi = inject(ItemsService);
  readonly sent = signal<BorrowingRequest[]>([]);
  readonly received = signal<BorrowingRequest[]>([]);
  readonly pendingCount = computed(() => this.received().filter((request) => request.status === 'PENDING').length);
  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly sentError = signal<string | null>(null);
  readonly receivedError = signal<string | null>(null);
  readonly actionError = signal<string | null>(null);

  ngOnInit(): void {
    this.reload().pipe(takeUntilDestroyed(this.destroyRef)).subscribe();
  }

  approve(request: BorrowingRequest): void {
    this.confirm(request, {
      title: 'Approve this request?',
      message: `'${request.item.name}' will be marked as borrowed until you confirm its return. Other pending requests for this item will be rejected.`,
      confirmLabel: 'Approve',
    }, () => this.api.approve(request.id));
  }

  cancel(request: BorrowingRequest): void {
    this.confirm(request, {
      title: 'Cancel this request?',
      message: `Your request for '${request.item.name}' will be cancelled.`,
      confirmLabel: 'Cancel request',
    }, () => this.api.cancel(request.id));
  }

  reject(request: BorrowingRequest): void {
    if (this.busy() || this.loading() || request.status !== 'PENDING') return;
    const result = this.dialog.open<RejectDialogComponent, void, RejectDialogResult>(RejectDialogComponent).afterClosed();
    this.run(result, (value) => value ? this.api.reject(request.id, value.note) : null);
  }

  private confirm(request: BorrowingRequest, data: ConfirmDialogData, action: () => Observable<BorrowingRequest>): void {
    if (this.busy() || this.loading() || request.status !== 'PENDING') return;
    const result = this.dialog.open<ConfirmDialogComponent, ConfirmDialogData, boolean>(ConfirmDialogComponent, { data }).afterClosed();
    this.run(result, (confirmed) => confirmed ? action() : null);
  }

  private run<T>(result: Observable<T>, action: (value: T) => Observable<BorrowingRequest> | null): void {
    this.busy.set(true);
    this.actionError.set(null);
    result.pipe(
      switchMap((value) => {
        const change = action(value);
        return change ? change.pipe(switchMap(() => this.reload())) : of(null);
      }),
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.busy.set(false)),
    ).subscribe({ error: (err) => this.actionError.set(apiErrorMessage(err)) });
  }

  private reload() {
    this.loading.set(true);
    const load = (source: Observable<BorrowingRequest[]>) => source.pipe(
      map((rows) => ({ rows, error: null })),
      catchError((err) => of({ rows: [], error: apiErrorMessage(err) })),
    );
    return forkJoin({
      sent: load(this.api.listSent()),
      received: load(this.api.listReceived()),
    }).pipe(
      map(({ sent, received }) => {
        this.sent.set(sent.rows);
        this.received.set(received.rows);
        this.sentError.set(sent.error);
        this.receivedError.set(received.error);
      }),
      finalize(() => this.loading.set(false)),
    );
  }
}
