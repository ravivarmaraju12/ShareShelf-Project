import { Injectable, effect, inject, signal, untracked } from '@angular/core';
import { AuthService } from '../auth/auth.service';
import { LatLng } from '../models/location.model';
import { round6 } from './location.service';

@Injectable({ providedIn: 'root' })
export class MyLocationService {
  private readonly auth = inject(AuthService);

  private readonly _location = signal<LatLng | null>(null);
  readonly location = this._location.asReadonly();

  constructor() {
    // Forget the location when the member logs out.
    effect(() => {
      if (!this.auth.isLoggedIn()) {
        untracked(() => this._location.set(null));
      }
    });
  }

  set(value: LatLng): void {
    this._location.set({ lat: round6(value.lat), lng: round6(value.lng) });
  }

  clear(): void {
    this._location.set(null);
  }
}
