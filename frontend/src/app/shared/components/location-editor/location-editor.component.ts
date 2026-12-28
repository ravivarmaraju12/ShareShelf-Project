import { Component, DestroyRef, inject, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { finalize } from 'rxjs';
import { MyLocationService } from '../../../core/location/my-location.service';
import { apiErrorMessage } from '../../../core/utils/api-error';
import { createLocationGroup } from '../location-input/location-form';
import { LocationInputComponent } from '../location-input/location-input.component';

@Component({
  selector: 'app-location-editor',
  imports: [ReactiveFormsModule, MatButtonModule, LocationInputComponent],
  templateUrl: './location-editor.component.html',
  styleUrls: ['./location-editor.component.scss'],
})
export class LocationEditorComponent {
  private readonly myLocation = inject(MyLocationService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly initial = this.myLocation.location();
  readonly group = createLocationGroup(this.initial
    ? { latitude: this.initial.lat, longitude: this.initial.lng, label: this.initial.label }
    : undefined);
  readonly showingSaved = signal(this.initial !== null);
  readonly saved = output<void>();
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);

  save(): void {
    const { latitude, longitude, label } = this.group.getRawValue();
    if (this.saving() || this.group.invalid || latitude === null || longitude === null) return;
    this.error.set(null);
    this.saving.set(true);
    this.myLocation.save(latitude, longitude, label).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.saving.set(false)),
    ).subscribe({
      next: (profile) => {
        if (profile.location) this.group.reset({
          latitude: profile.location.lat,
          longitude: profile.location.lng,
          label: profile.location.label,
        });
        this.showingSaved.set(profile.location !== null);
        this.saved.emit();
      },
      error: (err) => this.error.set(apiErrorMessage(err)),
    });
  }
}
