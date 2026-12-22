import { DecimalPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MyLocationService } from '../../core/location/my-location.service';
import { createLocationGroup } from '../../shared/components/location-input/location-form';
import { LocationInputComponent } from '../../shared/components/location-input/location-input.component';

@Component({
  selector: 'app-my-location',
  imports: [DecimalPipe, MatCardModule, MatButtonModule, LocationInputComponent],
  templateUrl: './my-location.component.html',
  styleUrls: ['./my-location.component.scss'],
})
export class MyLocationComponent {
  private readonly myLocation = inject(MyLocationService);

  readonly current = this.myLocation.location;
  readonly saved = signal(false);

  readonly group = createLocationGroup(
    this.current() ? { latitude: this.current()!.lat, longitude: this.current()!.lng } : undefined,
  );

  save(): void {
    this.saved.set(false);
    if (this.group.invalid) {
      this.group.markAllAsTouched();
      return;
    }
    const { latitude, longitude } = this.group.getRawValue();
    this.myLocation.set({ lat: latitude!, lng: longitude! });
    this.saved.set(true);
  }

  clear(): void {
    this.myLocation.clear();
    this.group.reset();
    this.saved.set(false);
  }
}
