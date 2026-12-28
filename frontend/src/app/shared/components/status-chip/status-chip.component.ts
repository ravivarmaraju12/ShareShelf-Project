import { Component, computed, input } from '@angular/core';
import { AvailabilityStatus } from '../../../core/models/item.model';

const LABELS: Record<AvailabilityStatus, string> = {
  AVAILABLE: 'Available',
  UNAVAILABLE: 'Unavailable',
  BORROWED: 'Borrowed',
};

@Component({
  selector: 'app-status-chip',
  templateUrl: './status-chip.component.html',
  styleUrls: ['./status-chip.component.scss'],
})
export class StatusChipComponent {
  readonly status = input.required<AvailabilityStatus>();
  readonly label = computed(() => LABELS[this.status()]);
}
