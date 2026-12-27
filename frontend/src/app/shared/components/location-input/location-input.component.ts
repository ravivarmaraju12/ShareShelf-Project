import { Component, DestroyRef, inject, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { Subscription, catchError, finalize, firstValueFrom, of } from 'rxjs';
import { LocationError, LocationService } from '../../../core/location/location.service';
import { Place } from '../../../core/models/place.model';
import { PlacesService } from '../../../core/places/places.service';
import { apiErrorMessage } from '../../../core/utils/api-error';
import { LocationGroup } from './location-form';

@Component({
  selector: 'app-location-input',
  imports: [ReactiveFormsModule, MatButtonModule, MatFormFieldModule, MatInputModule],
  templateUrl: './location-input.component.html',
  styleUrls: ['./location-input.component.scss'],
})
export class LocationInputComponent {
  private readonly locationService = inject(LocationService);
  private readonly places = inject(PlacesService);
  private readonly destroyRef = inject(DestroyRef);
  private searchRequest?: Subscription;

  readonly group = input.required<LocationGroup>();
  readonly unlabeledLocation = input('your current location');
  readonly locked = input(false);
  readonly placeChosen = output<string | null>();

  readonly query = new FormControl('', { nonNullable: true });
  readonly results = signal<Place[] | null>(null);
  readonly searching = signal(false);
  readonly locating = signal(false);
  readonly error = signal<string | null>(null);

  constructor() {
    this.query.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      this.clearSearch();
    });
  }

  get selection(): string | null {
    const { latitude, longitude, label } = this.group().getRawValue();
    return latitude === null || longitude === null ? null : label || this.unlabeledLocation();
  }

  search(event?: Event): void {
    event?.preventDefault();
    if (this.locked() || this.searching() || this.locating() || this.selection) return;
    this.clearSearch();
    const q = this.query.value.trim();
    if (q.length < 3) {
      this.error.set('Type at least 3 characters');
      return;
    }
    if (q.length > 100) {
      this.error.set('Use up to 100 characters');
      return;
    }
    this.searching.set(true);
    this.searchRequest = this.places.search(q).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.searching.set(false)),
    ).subscribe({
      next: (places) => this.results.set(places.slice(0, 5)),
      error: (err) => this.error.set(apiErrorMessage(err)),
    });
  }

  choose({ lat, lng, label }: Place): void {
    if (!this.locked() && !this.locating()) this.select(lat, lng, label);
  }

  change(): void {
    if (!this.locked()) this.group().reset();
  }

  async useMyLocation(): Promise<void> {
    if (this.locked() || this.locating() || this.searching() || this.selection) return;
    this.clearSearch();
    this.locating.set(true);
    try {
      const { lat, lng } = await this.locationService.getCurrent();
      if (this.destroyRef.destroyed) return;
      const place = await firstValueFrom(
        this.places.reverse(lat, lng).pipe(
          catchError(() => of(null)),
          takeUntilDestroyed(this.destroyRef),
        ),
        { defaultValue: null },
      );
      if (!this.destroyRef.destroyed) this.select(lat, lng, place?.label ?? null);
    } catch (err) {
      if (!this.destroyRef.destroyed) {
        this.error.set(err instanceof LocationError ? err.message : 'Could not get your location.');
      }
    } finally {
      this.locating.set(false);
    }
  }

  private select(lat: number, lng: number, label: string | null): void {
    this.group().patchValue({ latitude: lat, longitude: lng, label });
    this.group().markAsDirty();
    this.query.reset();
    this.placeChosen.emit(label);
  }

  private clearSearch(): void {
    this.searchRequest?.unsubscribe();
    this.results.set(null);
    this.error.set(null);
  }
}
