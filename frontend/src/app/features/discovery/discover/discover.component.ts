import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { DiscoveryService } from '../../../core/discovery/discovery.service';
import { CategoriesService } from '../../../core/items/categories.service';
import { ItemsService } from '../../../core/items/items.service';
import { MyLocationService } from '../../../core/location/my-location.service';
import { DiscoveryBandFilter, DiscoveryPage, DiscoverySearch } from '../../../core/models/discovery.model';
import { Category, conditionLabel } from '../../../core/models/item.model';
import { apiErrorMessage } from '../../../core/utils/api-error';
import { LocationInputComponent } from '../../../shared/components/location-input/location-input.component';
import { createLocationGroup } from '../../../shared/components/location-input/location-form';

@Component({
  selector: 'app-discover',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatButtonToggleModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    LocationInputComponent,
  ],
  templateUrl: './discover.component.html',
  styleUrls: ['./discover.component.scss'],
})
export class DiscoverComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly discovery = inject(DiscoveryService);
  private readonly categoryApi = inject(CategoriesService);
  private readonly myLocation = inject(MyLocationService);
  private readonly destroyRef = inject(DestroyRef);
  private requestId = 0;
  // Pagination must keep using the submitted filters even when the form is edited.
  private lastSearch: DiscoverySearch | null = null;

  readonly itemsApi = inject(ItemsService);
  readonly conditionLabel = conditionLabel;
  readonly location = createLocationGroup();
  readonly filters = this.fb.nonNullable.group({
    q: ['', [Validators.maxLength(100)]],
    categoryId: this.fb.nonNullable.control<number | 'ALL'>('ALL'),
    band: this.fb.nonNullable.control<DiscoveryBandFilter>('ALL'),
  });
  readonly categories = signal<Category[]>([]);
  readonly categoryError = signal<string | null>(null);
  readonly error = signal<string | null>(null);
  readonly loading = signal(false);
  readonly result = signal<DiscoveryPage | null>(null);
  readonly groups = computed(() => {
    const items = this.result()?.items ?? [];
    return [
      { label: 'Nearby (up to 5 km)', items: items.filter((item) => item.band === 'NEARBY') },
      { label: 'Moderate (5 to 10 km)', items: items.filter((item) => item.band === 'MODERATE') },
    ];
  });

  ngOnInit(): void {
    this.categoryApi.list().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (categories) => this.categories.set(categories),
      error: (err) => this.categoryError.set(apiErrorMessage(err)),
    });

    const current = this.myLocation.location();
    if (current) {
      this.location.patchValue({ latitude: current.lat, longitude: current.lng });
      this.search();
    }
  }

  search(): void {
    this.location.markAllAsTouched();
    this.filters.markAllAsTouched();
    if (this.location.invalid || this.filters.invalid) return;
    const { latitude, longitude } = this.location.getRawValue();
    if (latitude === null || longitude === null) return;
    const { q, categoryId, band } = this.filters.getRawValue();
    const text = q.trim();

    this.result.set(null);
    this.lastSearch = null;
    this.fetch({
      lat: latitude,
      lng: longitude,
      ...(categoryId === 'ALL' ? {} : { category_id: categoryId }),
      ...(text ? { q: text } : {}),
      band,
      page: 1,
      page_size: 20,
    });
  }

  loadMore(): void {
    const result = this.result();
    if (this.loading() || !result?.has_more || !this.lastSearch) return;
    this.fetch({ ...this.lastSearch, page: result.page + 1 });
  }

  private fetch(input: DiscoverySearch): void {
    const requestId = ++this.requestId;
    this.loading.set(true);
    this.error.set(null);
    this.discovery.search(input).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (response) => {
        if (requestId !== this.requestId) return;
        const previous = this.result();
        this.result.set(previous && input.page > 1
          ? { ...response, items: [...previous.items, ...response.items] }
          : response);
        this.lastSearch = input;
        this.myLocation.set({ lat: input.lat, lng: input.lng });
        this.loading.set(false);
      },
      error: (err) => {
        if (requestId !== this.requestId) return;
        this.error.set(apiErrorMessage(err));
        this.loading.set(false);
      },
    });
  }
}
