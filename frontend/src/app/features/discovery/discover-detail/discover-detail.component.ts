import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { Subscription, catchError, finalize, map, of, switchMap } from 'rxjs';
import { BorrowingRequestsService } from '../../../core/borrowing/borrowing-requests.service';
import { DiscoveryService } from '../../../core/discovery/discovery.service';
import { ItemsService } from '../../../core/items/items.service';
import { MAX_REQUEST_MESSAGE } from '../../../core/models/borrowing.model';
import { DiscoveryItemDetail } from '../../../core/models/discovery.model';
import { conditionLabel } from '../../../core/models/item.model';
import { apiErrorMessage } from '../../../core/utils/api-error';
import { localToday } from '../../../core/utils/local-date';
import { PricePipe, formatInr } from '../../../shared/pipes/price.pipe';

function utcDate(value: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00Z`);
  const time = date.getTime();
  return Number.isFinite(time) && date.toISOString().slice(0, 10) === value ? time : null;
}

@Component({
  selector: 'app-discover-detail',
  imports: [RouterLink, ReactiveFormsModule, MatButtonModule, MatFormFieldModule, MatInputModule, PricePipe],
  templateUrl: './discover-detail.component.html',
  styleUrls: ['./discover-detail.component.scss'],
})
export class DiscoverDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly discovery = inject(DiscoveryService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly requestsApi = inject(BorrowingRequestsService);
  private readonly fb = inject(FormBuilder);
  private requestSubscription?: Subscription;

  readonly today = localToday;
  readonly maxMessage = MAX_REQUEST_MESSAGE;
  readonly requestForm = this.fb.nonNullable.group({
    start: ['', Validators.required],
    end: ['', Validators.required],
    message: ['', Validators.maxLength(MAX_REQUEST_MESSAGE)],
  });
  readonly sending = signal(false);
  readonly requestSent = signal(false);
  readonly requestError = signal<string | null>(null);

  readonly itemsApi = inject(ItemsService);
  readonly conditionLabel = conditionLabel;
  readonly item = signal<DiscoveryItemDetail | null>(null);
  private readonly dates = toSignal(this.requestForm.valueChanges);
  readonly estimate = computed(() => {
    const price = this.item()?.price_per_day ?? 0;
    const { start, end } = this.dates() ?? {};
    if (price <= 0 || !start || !end || start < localToday()) return null;
    const from = utcDate(start);
    const to = utcDate(end);
    if (from === null || to === null || to < from) return null;
    const days = (to - from) / 86_400_000 + 1;
    return { days, total: formatInr((Math.round(price * 100) * days) / 100) };
  });
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly photoIndex = signal(0);
  readonly photo = computed(() => this.item()?.images[this.photoIndex()]);

  ngOnInit(): void {
    this.route.paramMap.pipe(
      switchMap((params) => {
        this.requestSubscription?.unsubscribe();
        this.requestForm.reset();
        this.requestSent.set(false);
        this.requestError.set(null);
        this.loading.set(true);
        this.error.set(null);
        this.item.set(null);
        this.photoIndex.set(0);
        const id = Number(params.get('id'));
        if (!Number.isSafeInteger(id) || id <= 0) {
          return of({ item: null, error: 'Item not found.' });
        }

        return this.discovery.get(id).pipe(
          map((item) => ({ item, error: null })),
          catchError((err: unknown) => of({
            item: null,
            error: err instanceof HttpErrorResponse && err.status === 404
              ? 'This item is not available any more.'
              : apiErrorMessage(err),
          })),
        );
      }),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe(({ item, error }) => {
      this.item.set(item);
      this.error.set(error);
      this.loading.set(false);
    });
  }

  requestBorrowing(): void {
    const detail = this.item();
    if (!detail || this.sending() || this.requestSent()) return;

    this.requestError.set(null);
    this.requestForm.markAllAsTouched();
    const { start, end, message } = this.requestForm.getRawValue();
    if (this.requestForm.invalid) return;
    if (start < localToday()) {
      this.requestError.set('The start date must not be in the past.');
      return;
    }
    if (end < start) {
      this.requestError.set('The end date must not be before the start date.');
      return;
    }

    this.sending.set(true);
    const text = message.trim();
    this.requestSubscription = this.requestsApi.create({
      item_id: detail.id,
      requested_start_date: start,
      requested_end_date: end,
      ...(text ? { message: text } : {}),
    }).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.sending.set(false)),
    ).subscribe({
      next: () => this.requestSent.set(true),
      error: (err) => this.requestError.set(apiErrorMessage(err)),
    });
  }
}
