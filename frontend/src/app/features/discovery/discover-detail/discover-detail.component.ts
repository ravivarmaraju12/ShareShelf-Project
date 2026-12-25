import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { catchError, map, of, switchMap } from 'rxjs';
import { DiscoveryService } from '../../../core/discovery/discovery.service';
import { ItemsService } from '../../../core/items/items.service';
import { DiscoveryItemDetail } from '../../../core/models/discovery.model';
import { conditionLabel } from '../../../core/models/item.model';
import { apiErrorMessage } from '../../../core/utils/api-error';

@Component({
  selector: 'app-discover-detail',
  imports: [RouterLink, MatButtonModule],
  templateUrl: './discover-detail.component.html',
  styleUrls: ['./discover-detail.component.scss'],
})
export class DiscoverDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly discovery = inject(DiscoveryService);
  private readonly destroyRef = inject(DestroyRef);

  readonly itemsApi = inject(ItemsService);
  readonly conditionLabel = conditionLabel;
  readonly item = signal<DiscoveryItemDetail | null>(null);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly photoIndex = signal(0);
  readonly photo = computed(() => this.item()?.images[this.photoIndex()]);

  ngOnInit(): void {
    this.route.paramMap.pipe(
      switchMap((params) => {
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
}
