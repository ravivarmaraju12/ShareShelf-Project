import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { LocationEditorComponent } from '../../../shared/components/location-editor/location-editor.component';

@Component({
  selector: 'app-change-location-dialog',
  imports: [MatButtonModule, MatDialogModule, LocationEditorComponent],
  templateUrl: './change-location-dialog.component.html',
  styleUrls: ['./change-location-dialog.component.scss'],
})
export class ChangeLocationDialogComponent {
  private readonly dialogRef = inject<MatDialogRef<ChangeLocationDialogComponent, boolean>>(MatDialogRef);

  close(saved = false): void {
    this.dialogRef.close(saved);
  }
}
