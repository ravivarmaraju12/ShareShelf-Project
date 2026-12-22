import { Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from '../auth/auth.service';
import { KycStatus } from '../models/kyc.model';

@Injectable({ providedIn: 'root' })
export class KycService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly baseUrl = `${environment.apiUrl}/kyc`;

  private readonly _status = signal<KycStatus | null>(null);
  readonly status = this._status.asReadonly();
  readonly isVerified = computed(() => this._status()?.status === 'VERIFIED');

  constructor() {
    // Forget the previous member's status when someone logs out.
    effect(() => {
      if (!this.auth.isLoggedIn()) {
        untracked(() => this._status.set(null));
      }
    });
  }

  loadStatus(): Observable<KycStatus> {
    return this.http.get<{ kyc: KycStatus }>(`${this.baseUrl}/status`).pipe(
      map((res) => res.kyc),
      tap((kyc) => this._status.set(kyc)),
    );
  }

  submit(body: FormData): Observable<KycStatus> {
    // Do NOT set a Content-Type header: the browser must add the multipart boundary.
    return this.http.post<{ kyc: KycStatus }>(this.baseUrl, body).pipe(
      map((res) => res.kyc),
      tap((kyc) => this._status.set(kyc)),
    );
  }

  getDocument(): Observable<Blob> {
    return this.http.get(`${this.baseUrl}/document`, { responseType: 'blob' });
  }
}
