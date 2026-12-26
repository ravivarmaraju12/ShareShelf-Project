import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, computed, effect, inject, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatCardModule } from '@angular/material/card';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { Subject, map, merge, of, switchMap, timer } from 'rxjs';
import { DiscoveryService } from '../../../core/discovery/discovery.service';
import { ItemsService } from '../../../core/items/items.service';
import { MyLocationService } from '../../../core/location/my-location.service';
import { DiscoveryBandFilter, DiscoveryCategory, DiscoveryPage, DiscoverySearch } from '../../../core/models/discovery.model';
import { conditionLabel } from '../../../core/models/item.model';
import { LatLng } from '../../../core/models/location.model';
import { apiErrorMessage } from '../../../core/utils/api-error';
import { LocationEditorComponent } from '../../../shared/components/location-editor/location-editor.component';
import { PricePipe } from '../../../shared/pipes/price.pipe';
import { ChangeLocationDialogComponent } from '../change-location-dialog/change-location-dialog.component';

@Component({
  selector: 'app-discover',
  imports: [ReactiveFormsModule, RouterLink, MatButtonModule, MatButtonToggleModule,
    MatCardModule, MatDialogModule, MatFormFieldModule, MatInputModule, LocationEditorComponent, PricePipe],
  templateUrl: './discover.component.html',
  styleUrls: ['./discover.component.scss'],
})
export class DiscoverComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly discovery = inject(DiscoveryService);
  private readonly myLocation = inject(MyLocationService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly dialog = inject(MatDialog);
  private readonly immediateSearch = new Subject<void>();
  private requestId = 0;
  private categoryRequestId = 0;
  private lastSearch: DiscoverySearch | null = null;
  private changingLocation = false;

  readonly itemsApi = inject(ItemsService);
  readonly conditionLabel = conditionLabel;
  readonly location = this.myLocation.location;
  readonly locationLoaded = this.myLocation.loaded;
  readonly locationError = this.myLocation.error;
  readonly filters = this.fb.nonNullable.group({
    q: ['', [Validators.maxLength(100)]],
    band: this.fb.nonNullable.control<DiscoveryBandFilter>('ALL'),
  });
  readonly categoryId = signal<number | null>(null);
  readonly categories = signal<DiscoveryCategory[]>([]);
  readonly categoryError = signal<string | null>(null);
  readonly error = signal<string | null>(null);
  readonly loading = signal(false);
  readonly result = signal<DiscoveryPage | null>(null);
  readonly groups = computed(() => {
    const items = this.result()?.items ?? [];
    return [
      { label: 'Nearby (up to 5 km)', items: items.filter((item) => item.band === 'NEARBY') },
      { label: 'Moderately nearby (5 to 10 km)', items: items.filter((item) => item.band === 'MODERATE') },
    ];
  });

  constructor() {
    effect(() => {
      const location = this.location();
      untracked(() => {
        if (!this.changingLocation) this.refresh(location);
      });
    });
  }

  ngOnInit(): void {
    merge(
      this.filters.controls.q.valueChanges.pipe(map(() => true)),
      this.filters.controls.band.valueChanges.pipe(map(() => false)),
      this.immediateSearch.pipe(map(() => false)),
    ).pipe(
      switchMap((debounce) => {
        this.resetSearch();
        return debounce ? timer(250) : of(0);
      }),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe(() => this.search());
    this.loadLocation();
  }

  loadLocation(): void {
    this.myLocation.load();
  }

  changeLocation(): void {
    this.changingLocation = true;
    this.dialog.open<ChangeLocationDialogComponent, undefined, boolean>(ChangeLocationDialogComponent, {
      width: '34rem',
    }).afterClosed().pipe(takeUntilDestroyed(this.destroyRef)).subscribe((saved) => {
      this.changingLocation = false;
      if (saved || !this.location()) this.refresh(this.location());
    });
  }

  selectCategory(id: number | null): void {
    if (id === this.categoryId()) return;
    this.categoryId.set(id);
    this.immediateSearch.next();
  }

  loadMore(): void {
    const result = this.result();
    const location = this.location();
    if (!location || this.loading() || !result?.has_more || !this.lastSearch) return;
    this.fetch({ ...this.lastSearch, page: result.page + 1 }, location);
  }

  private refresh(location: LatLng | null): void {
    const requestId = ++this.categoryRequestId;
    this.categories.set([]);
    this.categoryError.set(null);
    this.immediateSearch.next();
    if (!location) {
      this.categoryId.set(null);
      return;
    }
    this.discovery.categories().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (categories) => {
        if (requestId !== this.categoryRequestId || location !== this.location()) return;
        const top = categories.slice(0, 8);
        this.categories.set(top);
        if (!top.some(({ id }) => id === this.categoryId())) this.selectCategory(null);
      },
      error: (err) => {
        if (requestId !== this.categoryRequestId || location !== this.location()) return;
        if (!this.handleMissingLocation(err)) {
          this.categoryError.set(apiErrorMessage(err));
          this.selectCategory(null);
        }
      },
    });
  }

  private resetSearch(): void {
    ++this.requestId;
    this.lastSearch = null;
    this.result.set(null);
    this.error.set(null);
    this.loading.set(false);
  }

  private search(): void {
    const location = this.location();
    if (!location || this.filters.invalid) return;
    const { q, band } = this.filters.getRawValue();
    const text = q.trim();
    const categoryId = this.categoryId();
    this.fetch({
      ...(categoryId === null ? {} : { category_id: categoryId }),
      ...(text ? { q: text } : {}),
      band,
      page: 1,
      page_size: 20,
    }, location);
  }

  private fetch(input: DiscoverySearch, location: LatLng): void {
    const requestId = ++this.requestId;
    this.loading.set(true);
    this.error.set(null);
    this.discovery.search(input).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (response) => {
        if (requestId !== this.requestId || location !== this.location()) return;
        const previous = this.result();
        this.result.set(previous && input.page > 1
          ? { ...response, items: [...previous.items, ...response.items] }
          : response);
        this.lastSearch = input;
        this.loading.set(false);
      },
      error: (err) => {
        if (requestId !== this.requestId || location !== this.location()) return;
        this.loading.set(false);
        if (!this.handleMissingLocation(err)) this.error.set(apiErrorMessage(err));
      },
    });
  }

  private handleMissingLocation(err: unknown): boolean {
    if (!(err instanceof HttpErrorResponse) || err.error?.code !== 'LOCATION_REQUIRED') return false;
    this.myLocation.markMissing();
    return true;
  }
}
