import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog } from '@angular/material/dialog';
import { ItemsService } from '../../../core/items/items.service';
import { Item, conditionLabel } from '../../../core/models/item.model';
import { apiErrorMessage } from '../../../core/utils/api-error';
import {
  ConfirmDialogComponent,
  ConfirmDialogData,
} from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { StatusChipComponent } from '../../../shared/components/status-chip/status-chip.component';
import { PricePipe } from '../../../shared/pipes/price.pipe';

@Component({
  selector: 'app-my-items',
  imports: [RouterLink, MatButtonModule, MatCardModule, StatusChipComponent, PricePipe],
  templateUrl: './my-items.component.html',
  styleUrls: ['./my-items.component.scss'],
})
export class MyItemsComponent implements OnInit {
  private readonly itemsApi = inject(ItemsService);
  private readonly dialog = inject(MatDialog);

  readonly items = signal<Item[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly busyId = signal<number | null>(null);
  readonly actionError = signal<string | null>(null);

  readonly conditionLabel = conditionLabel;

  ngOnInit(): void {
    this.itemsApi.list().subscribe({
      next: (items) => {
        this.items.set(items);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(apiErrorMessage(err));
        this.loading.set(false);
      },
    });
  }

  thumbnail(item: Item): string | null {
    const first = item.images[0];
    return first ? this.itemsApi.imageUrl(first.url) : null;
  }

  toggleAvailability(item: Item): void {
    if (this.busyId() !== null || item.availability_status === 'BORROWED') return;
    const next = item.availability_status === 'AVAILABLE' ? 'UNAVAILABLE' : 'AVAILABLE';
    this.busyId.set(item.id);
    this.actionError.set(null);
    this.itemsApi.setAvailability(item.id, next).subscribe({
      next: (updated) => {
        this.items.update((list) => list.map((i) => (i.id === updated.id ? updated : i)));
        this.busyId.set(null);
      },
      error: (err) => {
        this.actionError.set(apiErrorMessage(err));
        this.busyId.set(null);
      },
    });
  }

  confirmRemove(item: Item): void {
    if (this.busyId() !== null || item.availability_status === 'BORROWED') return;
    const data: ConfirmDialogData = {
      title: 'Delete this item?',
      message: `"${item.name}" will be removed from your listings. This cannot be undone.`,
      confirmLabel: 'Delete',
    };
    this.dialog
      .open(ConfirmDialogComponent, { data })
      .afterClosed()
      .subscribe((confirmed) => {
        if (confirmed) this.remove(item);
      });
  }

  private remove(item: Item): void {
    this.busyId.set(item.id);
    this.actionError.set(null);
    this.itemsApi.remove(item.id).subscribe({
      next: () => {
        this.items.update((list) => list.filter((i) => i.id !== item.id));
        this.busyId.set(null);
      },
      error: (err) => {
        this.actionError.set(apiErrorMessage(err));
        this.busyId.set(null);
      },
    });
  }
}
