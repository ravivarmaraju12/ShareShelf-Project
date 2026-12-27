import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { Observable, defer, filter, finalize, shareReplay, tap } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { Profile } from '../models/profile.model';
import { ProfileService } from '../profile/profile.service';
import { apiErrorMessage } from '../utils/api-error';

@Injectable({ providedIn: 'root' })
export class MyLocationService {
  private readonly auth = inject(AuthService);
  private readonly profile = inject(ProfileService);
  private readonly session = signal(this.auth.token());
  private readonly saved = signal<Pick<Profile, 'location' | 'location_updated_at'> | null>(null);
  private readonly loadError = signal<string | null>(null);
  private revision = 0;
  private pending: Observable<Profile> | null = null;

  private readonly current = computed(() => this.session() === this.auth.token() ? this.saved() : null);
  readonly location = computed(() => this.current()?.location ?? null);
  readonly updatedAt = computed(() => this.current()?.location_updated_at ?? null);
  readonly loaded = computed(() => this.current() !== null);
  readonly error = computed(() => this.session() === this.auth.token() ? this.loadError() : null);

  constructor() {
    effect(() => this.syncSession(this.auth.token()));
  }

  load(): void {
    if (!this.auth.token() || this.loaded() || this.pendingForCurrentSession()) return;
    this.readProfile().subscribe({ error: () => {} });
  }

  readProfile(): Observable<Profile> {
    return defer(() => {
      const token = this.auth.token();
      this.syncSession(token);
      if (this.pending) return this.pending;

      const revision = this.revision;
      const isCurrent = () => this.auth.token() === token && this.revision === revision;
      this.loadError.set(null);
      const request: Observable<Profile> = this.profile.get().pipe(
        filter(() => this.auth.token() === token),
        tap({
          next: (profile) => { if (isCurrent()) this.setSaved(profile); },
          error: (err) => {
            if (isCurrent() && !this.loaded()) this.loadError.set(apiErrorMessage(err));
          },
        }),
        finalize(() => { if (this.pending === request) this.pending = null; }),
        shareReplay({ bufferSize: 1, refCount: true }),
      );
      this.pending = request;
      return request;
    });
  }

  save(lat: number, lng: number, label: string | null): Observable<Profile> {
    return defer(() => {
      const token = this.auth.token();
      this.syncSession(token);
      return this.profile.saveLocation(lat, lng, label).pipe(
        filter(() => this.auth.token() === token),
        tap((profile) => {
          ++this.revision;
          this.setSaved(profile, true);
        }),
      );
    });
  }

  markMissing(): void {
    ++this.revision;
    this.setSaved({ location: null, location_updated_at: null });
  }

  private pendingForCurrentSession(): boolean {
    return this.session() === this.auth.token() && this.pending !== null;
  }

  private syncSession(token: string | null): void {
    if (this.session() === token) return;
    ++this.revision;
    this.session.set(token);
    this.saved.set(null);
    this.loadError.set(null);
    this.pending = null;
  }

  private setSaved(
    { location, location_updated_at }: Pick<Profile, 'location' | 'location_updated_at'>,
    force = false,
  ): void {
    const previous = this.saved();
    if (force || !previous || previous.location_updated_at !== location_updated_at ||
        previous.location?.lat !== location?.lat || previous.location?.lng !== location?.lng ||
        previous.location?.label !== location?.label) {
      this.saved.set({ location, location_updated_at });
    }
    this.loadError.set(null);
  }
}
