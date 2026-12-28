import { DatePipe } from '@angular/common';
import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { KycService } from '../../core/kyc/kyc.service';
import {
  IDENTITY_TYPE_OPTIONS,
  KYC_ALLOWED_TYPES,
  KYC_MAX_FILE_MB,
  KycStatus,
} from '../../core/models/kyc.model';
import { apiErrorMessage } from '../../core/utils/api-error';

@Component({
  selector: 'app-kyc',
  imports: [
    DatePipe,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
  ],
  templateUrl: './kyc.component.html',
  styleUrls: ['./kyc.component.scss'],
})
export class KycComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly kyc = inject(KycService);
  private readonly destroyRef = inject(DestroyRef);

  readonly status = this.kyc.status;
  readonly identityTypes = IDENTITY_TYPE_OPTIONS;
  readonly maxMb = KYC_MAX_FILE_MB;

  readonly loadingStatus = signal(true);
  readonly statusError = signal<string | null>(null);
  readonly submitting = signal(false);
  readonly error = signal<string | null>(null);
  readonly success = signal<string | null>(null);

  readonly file = signal<File | null>(null);
  readonly fileError = signal<string | null>(null);
  readonly previewUrl = signal<string | null>(null);

  readonly documentUrl = signal<string | null>(null);
  readonly documentLoading = signal(false);
  readonly documentError = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    full_name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    phone_number: [
      '',
      [
        Validators.required,
        (control: AbstractControl<string>) => {
          const phone = control.value.trim();
          return phone.length <= 20 && /^\+?[0-9\s\-()]{7,20}$/.test(phone) ? null : { phone: true };
        },
      ],
    ],
    identity_type: ['', [Validators.required]],
  });

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.revoke(this.previewUrl());
      this.revoke(this.documentUrl());
    });
  }

  ngOnInit(): void {
    this.kyc.loadStatus().subscribe({
      next: (s) => {
        this.prefill(s);
        this.loadingStatus.set(false);
      },
      error: (err) => {
        this.statusError.set(apiErrorMessage(err));
        this.loadingStatus.set(false);
      },
    });
  }

  typeLabel(value: string | undefined): string {
    return this.identityTypes.find((t) => t.value === value)?.label ?? value ?? '';
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const picked = input.files?.[0];
    input.value = '';
    if (!picked) return;

    this.success.set(null);
    if (!KYC_ALLOWED_TYPES.includes(picked.type)) {
      this.clearFile('Please choose a JPEG or PNG image.');
      return;
    }
    if (picked.size > this.maxMb * 1024 * 1024) {
      this.clearFile(`The image must be ${this.maxMb} MB or smaller.`);
      return;
    }

    this.revoke(this.previewUrl());
    this.file.set(picked);
    this.fileError.set(null);
    this.previewUrl.set(URL.createObjectURL(picked));
  }

  showDocument(): void {
    this.documentLoading.set(true);
    this.documentError.set(null);
    this.kyc.getDocument().subscribe({
      next: (blob) => {
        this.revoke(this.documentUrl());
        this.documentUrl.set(URL.createObjectURL(blob));
        this.documentLoading.set(false);
      },
      error: (err) => {
        this.documentError.set(apiErrorMessage(err));
        this.documentLoading.set(false);
      },
    });
  }

  hideDocument(): void {
    this.revoke(this.documentUrl());
    this.documentUrl.set(null);
  }

  submit(): void {
    if (this.submitting()) return;
    this.success.set(null);
    this.error.set(null);

    const chosen = this.file();
    if (this.form.invalid || !chosen) {
      this.form.markAllAsTouched();
      if (!chosen) this.fileError.set('Please choose an image of your identity document.');
      return;
    }

    const { full_name, phone_number, identity_type } = this.form.getRawValue();
    const body = new FormData();
    body.append('full_name', full_name.trim());
    body.append('phone_number', phone_number.trim());
    body.append('identity_type', identity_type);
    body.append('document', chosen);

    this.submitting.set(true);
    this.kyc.submit(body).subscribe({
      next: () => {
        this.success.set('Your details were submitted.');
        this.clearFile(null);
        this.hideDocument();
        this.submitting.set(false);
      },
      error: (err) => {
        this.error.set(apiErrorMessage(err));
        this.submitting.set(false);
      },
    });
  }

  private prefill(s: KycStatus): void {
    if (s.status === 'NOT_SUBMITTED') return;
    this.form.patchValue({
      full_name: s.full_name ?? '',
      phone_number: s.phone_number ?? '',
      identity_type: s.identity_type ?? '',
    });
  }

  private clearFile(message: string | null): void {
    this.revoke(this.previewUrl());
    this.previewUrl.set(null);
    this.file.set(null);
    this.fileError.set(message);
  }

  private revoke(url: string | null): void {
    if (url) URL.revokeObjectURL(url);
  }
}
