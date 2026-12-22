import { Component, inject, input, signal } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { LocationError, LocationService } from '../../../core/location/location.service';
import { LocationGroup } from './location-form';

@Component({
  selector: 'app-location-input',
  imports: [ReactiveFormsModule, MatButtonModule, MatFormFieldModule, MatInputModule],
  templateUrl: './location-input.component.html',
  styleUrls: ['./location-input.component.scss'],
})
export class LocationInputComponent {
  private readonly locationService = inject(LocationService);

  readonly group = input.required<LocationGroup>();

  readonly locating = signal(false);
  readonly locateError = signal<string | null>(null);

  async useMyLocation(): Promise<void> {
    if (this.locating()) return;
    this.locating.set(true);
    this.locateError.set(null);
    try {
      const { lat, lng } = await this.locationService.getCurrent();
      this.group().patchValue({ latitude: lat, longitude: lng });
      this.group().markAsDirty();
    } catch (err) {
      this.locateError.set(
        err instanceof LocationError ? err.message : 'Could not get your location.',
      );
    } finally {
      this.locating.set(false);
    }
  }
}
