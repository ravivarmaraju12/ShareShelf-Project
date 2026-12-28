import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { firstValueFrom } from 'rxjs';
import { CategoriesService } from '../../../core/items/categories.service';
import { ItemsService } from '../../../core/items/items.service';
import {
  Category,
  ITEM_CONDITION_OPTIONS,
  MAX_PRICE_PER_DAY,
  ITEM_IMAGE_ALLOWED_TYPES,
  ITEM_IMAGE_MAX_MB,
  Item,
  ItemImage,
  ItemInput,
  MAX_IMAGES_PER_ITEM,
} from '../../../core/models/item.model';
import { apiErrorMessage } from '../../../core/utils/api-error';
import { createLocationGroup } from '../../../shared/components/location-input/location-form';
import { LocationInputComponent } from '../../../shared/components/location-input/location-input.component';

interface PendingImage {
  key: number;
  file: File;
  previewUrl: string;
  error: string | null;
}

@Component({
  selector: 'app-item-form',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    LocationInputComponent,
  ],
  templateUrl: './item-form.component.html',
  styleUrls: ['./item-form.component.scss'],
})
export class ItemFormComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly itemsApi = inject(ItemsService);
  private readonly categoriesApi = inject(CategoriesService);
  private readonly destroyRef = inject(DestroyRef);
  private nextKey = 0;
  private autoFilledArea: string | null = null;

  readonly conditions = ITEM_CONDITION_OPTIONS;
  readonly maxImages = MAX_IMAGES_PER_ITEM;
  readonly maxPrice = MAX_PRICE_PER_DAY;
  readonly maxMb = ITEM_IMAGE_MAX_MB;

  readonly categories = signal<Category[]>([]);
  readonly categoriesError = signal<string | null>(null);
  readonly itemId = signal<number | null>(null);
  readonly isEdit = computed(() => this.itemId() !== null);
  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);

  readonly existingImages = signal<ItemImage[]>([]);
  readonly pending = signal<PendingImage[]>([]);
  readonly imageError = signal<string | null>(null);
  readonly removingImageId = signal<number | null>(null);
  readonly remainingSlots = computed(
    () => this.maxImages - this.existingImages().length - this.pending().length,
  );

  readonly form = new FormGroup({
    name: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(2), Validators.maxLength(120)],
    }),
    category_id: new FormControl<number | null>(null, [Validators.required]),
    item_condition: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    price_per_day: new FormControl<number | null>(0, [
      Validators.required, Validators.min(0), Validators.max(MAX_PRICE_PER_DAY),
    ]),
    description: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(10), Validators.maxLength(1000)],
    }),
    approximate_location: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(2), Validators.maxLength(150)],
    }),
    pickup: createLocationGroup(),
  });

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.pending().forEach((p) => URL.revokeObjectURL(p.previewUrl));
    });
  }

  ngOnInit(): void {
    this.categoriesApi.list().subscribe({
      next: (categories) => this.categories.set(categories),
      error: (err) => this.categoriesError.set(apiErrorMessage(err)),
    });

    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam === null) {
      this.loading.set(false);
      return;
    }

    const id = Number(idParam);
    if (!Number.isInteger(id) || id <= 0) {
      this.loadError.set('Item not found.');
      this.loading.set(false);
      return;
    }

    this.itemsApi.get(id).subscribe({
      next: (item) => {
        this.itemId.set(item.id);
        this.fill(item);
        this.loading.set(false);
      },
      error: (err) => {
        this.loadError.set(apiErrorMessage(err));
        this.loading.set(false);
      },
    });
  }

  imageSrc(image: ItemImage): string {
    return this.itemsApi.imageUrl(image.url);
  }

  fillAreaName(label: string | null): void {
    const area = this.form.controls.approximate_location;
    if (label && (!area.value.trim() || area.value === this.autoFilledArea)) {
      area.setValue(label);
      this.autoFilledArea = label;
    }
  }

  onFilesSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    input.value = '';
    if (this.saving()) return;
    this.imageError.set(null);

    const messages: string[] = [];
    const accepted: PendingImage[] = [];
    for (const file of files) {
      if (accepted.length >= this.remainingSlots()) {
        messages.push(`An item can have at most ${this.maxImages} images.`);
        break;
      }
      if (!ITEM_IMAGE_ALLOWED_TYPES.includes(file.type)) {
        messages.push(`${file.name}: only JPEG or PNG images are allowed.`);
        continue;
      }
      if (file.size > this.maxMb * 1024 * 1024) {
        messages.push(`${file.name}: the image must be ${this.maxMb} MB or smaller.`);
        continue;
      }
      accepted.push({ key: this.nextKey++, file, previewUrl: URL.createObjectURL(file), error: null });
    }

    if (accepted.length > 0) this.pending.update((list) => [...list, ...accepted]);
    if (messages.length > 0) this.imageError.set(messages.join(' '));
  }

  removePending(entry: PendingImage): void {
    URL.revokeObjectURL(entry.previewUrl);
    this.pending.update((list) => list.filter((p) => p.key !== entry.key));
  }

  removeExisting(image: ItemImage): void {
    const id = this.itemId();
    if (id === null || this.saving() || this.removingImageId() !== null) return;
    this.removingImageId.set(image.id);
    this.imageError.set(null);
    this.itemsApi.deleteImage(id, image.id).subscribe({
      next: () => {
        this.existingImages.update((list) => list.filter((i) => i.id !== image.id));
        this.removingImageId.set(null);
      },
      error: (err) => {
        this.imageError.set(apiErrorMessage(err));
        this.removingImageId.set(null);
      },
    });
  }

  async submit(): Promise<void> {
    if (this.saving() || this.removingImageId() !== null) return;
    this.error.set(null);

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    try {
      const body = this.buildBody();
      const existingId = this.itemId();
      const item =
        existingId === null
          ? await firstValueFrom(this.itemsApi.create(body))
          : await firstValueFrom(this.itemsApi.update(existingId, body));

      // From now on this page edits the saved item, so a retry never creates a duplicate.
      this.itemId.set(item.id);
      this.existingImages.set(item.images);

      const failed = await this.uploadPending(item.id);
      if (failed === 0) {
        if (!this.destroyRef.destroyed) await this.router.navigateByUrl('/items');
        return;
      }
      this.error.set(
        `The item was saved, but ${failed} image(s) could not be uploaded. You can try again.`,
      );
    } catch (err) {
      this.error.set(apiErrorMessage(err));
    } finally {
      this.saving.set(false);
    }
  }

  private async uploadPending(itemId: number): Promise<number> {
    let failed = 0;
    for (const entry of [...this.pending()]) {
      try {
        const image = await firstValueFrom(this.itemsApi.uploadImage(itemId, entry.file));
        this.existingImages.update((list) => [...list, image]);
        URL.revokeObjectURL(entry.previewUrl);
        this.pending.update((list) => list.filter((p) => p.key !== entry.key));
      } catch (err) {
        failed++;
        const message = apiErrorMessage(err);
        this.pending.update((list) =>
          list.map((p) => (p.key === entry.key ? { ...p, error: message } : p)),
        );
      }
    }
    return failed;
  }

  private buildBody(): ItemInput {
    const v = this.form.getRawValue();
    return {
      name: v.name.trim(),
      category_id: v.category_id!,
      description: v.description.trim(),
      item_condition: v.item_condition,
      price_per_day: v.price_per_day!,
      pickup_latitude: v.pickup.latitude!,
      pickup_longitude: v.pickup.longitude!,
      approximate_location: v.approximate_location.trim(),
    };
  }

  private fill(item: Item): void {
    this.form.patchValue({
      name: item.name,
      category_id: item.category_id,
      item_condition: item.item_condition,
      price_per_day: item.price_per_day,
      description: item.description,
      approximate_location: item.approximate_location,
      pickup: {
        latitude: item.pickup_latitude,
        longitude: item.pickup_longitude,
        label: item.approximate_location,
      },
    });
    this.existingImages.set(item.images);
  }
}
