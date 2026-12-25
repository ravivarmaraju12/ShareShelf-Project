import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { finalize } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { MyLocationService } from '../../core/location/my-location.service';
import { ProfileDetails } from '../../core/models/profile.model';
import { ProfileService } from '../../core/profile/profile.service';
import { apiErrorMessage } from '../../core/utils/api-error';
import { LocationEditorComponent } from '../../shared/components/location-editor/location-editor.component';

function validateName(control: AbstractControl<string>): ValidationErrors | null {
  const length = control.value.trim().length;
  return length >= 2 && length <= 100 ? null : { name: true };
}

function validatePhone(control: AbstractControl<string>): ValidationErrors | null {
  const phone = control.value.trim();
  return !phone || (phone.length <= 20 && /^\+?[0-9\s\-()]{7,20}$/.test(phone))
    ? null : { phone: true };
}

@Component({
  selector: 'app-profile',
  imports: [DatePipe, DecimalPipe, ReactiveFormsModule, MatButtonModule,
    MatFormFieldModule, MatInputModule, LocationEditorComponent],
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.scss'],
})
export class ProfileComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly profile = inject(ProfileService);
  private readonly myLocation = inject(MyLocationService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(FormBuilder);

  readonly form = this.fb.nonNullable.group({
    name: ['', validateName],
    email: [{ value: '', disabled: true }],
    phone: ['', validatePhone],
  });
  readonly details = signal<ProfileDetails | null>(null);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly loadError = signal<string | null>(null);
  readonly saveError = signal<string | null>(null);
  readonly profileSaved = signal(false);
  readonly locationSaved = signal(false);
  readonly location = this.myLocation.location;
  readonly updatedAt = this.myLocation.updatedAt;

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    if (this.loading()) return;
    this.loadError.set(null);
    this.loading.set(true);
    this.myLocation.readProfile().pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.loading.set(false)),
    ).subscribe({
      next: (profile) => this.setDetails(profile),
      error: (err) => this.loadError.set(apiErrorMessage(err)),
    });
  }

  save(): void {
    if (this.saving()) return;
    this.profileSaved.set(false);
    this.saveError.set(null);
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const { name, phone } = this.form.getRawValue();
    const token = this.auth.token();
    this.saving.set(true);
    this.profile.updateDetails({ name: name.trim(), phone: phone.trim() }).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.saving.set(false)),
    ).subscribe({
      next: (profile) => {
        if (this.auth.token() !== token) return;
        this.setDetails(profile);
        this.auth.updateUserName(profile.name);
        this.profileSaved.set(true);
      },
      error: (err) => this.saveError.set(apiErrorMessage(err)),
    });
  }

  private setDetails({ name, email, phone, created_at, location_updated_at }: ProfileDetails): void {
    this.details.set({ name, email, phone, created_at, location_updated_at });
    this.form.reset({ name, email, phone: phone ?? '' });
  }
}
