import { Component, inject } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MAX_RESPONSE_NOTE } from '../../../core/models/borrowing.model';

export interface RejectDialogResult {
  note: string | undefined;
}

@Component({
  selector: 'app-reject-dialog',
  imports: [ReactiveFormsModule, MatButtonModule, MatDialogModule, MatFormFieldModule, MatInputModule],
  templateUrl: './reject-dialog.component.html',
})
export class RejectDialogComponent {
  private readonly dialog = inject<MatDialogRef<RejectDialogComponent, RejectDialogResult>>(MatDialogRef);
  readonly maxNote = MAX_RESPONSE_NOTE;
  readonly note = new FormControl('', {
    nonNullable: true,
    validators: [Validators.maxLength(MAX_RESPONSE_NOTE)],
  });

  reject(): void {
    if (this.note.invalid) return;
    this.dialog.close({ note: this.note.value.trim() || undefined });
  }
}
