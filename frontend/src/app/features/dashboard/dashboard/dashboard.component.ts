import { DatePipe } from '@angular/common';
import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { DashboardService } from '../../../core/dashboard/dashboard.service';
import { Dashboard } from '../../../core/models/dashboard.model';
import { apiErrorMessage } from '../../../core/utils/api-error';
import { localToday } from '../../../core/utils/local-date';
import { BorrowingStatusChipComponent } from '../../../shared/components/borrowing-status-chip/borrowing-status-chip.component';

@Component({
  selector: 'app-dashboard',
  imports: [DatePipe, RouterLink, MatButtonModule, MatCardModule, BorrowingStatusChipComponent],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss'],
})
export class DashboardComponent implements OnInit {
  private readonly api = inject(DashboardService);
  private readonly destroyRef = inject(DestroyRef);
  readonly dashboard = signal<Dashboard | null>(null);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly today = localToday;

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    if (this.loading()) return;
    this.loading.set(true);
    this.error.set(null);
    this.api.get().pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.loading.set(false)),
    ).subscribe({
      next: (dashboard) => this.dashboard.set(dashboard),
      error: (err) => this.error.set(apiErrorMessage(err)),
    });
  }
}
