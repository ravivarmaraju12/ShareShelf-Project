import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthResponse, LoginRequest, RegisterRequest, User } from '../models/user.model';
import { TokenStorage } from './token-storage.service';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly storage = inject(TokenStorage);
  private readonly baseUrl = `${environment.apiUrl}/auth`;

  private readonly _token = signal<string | null>(this.storage.get());
  private readonly _user = signal<User | null>(null);

  readonly user = this._user.asReadonly();
  readonly isLoggedIn = computed(() => this._token() !== null);

  token(): string | null {
    return this._token();
  }

  register(body: RegisterRequest): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(`${this.baseUrl}/register`, body)
      .pipe(tap((res) => this.startSession(res)));
  }

  login(body: LoginRequest): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(`${this.baseUrl}/login`, body)
      .pipe(tap((res) => this.startSession(res)));
  }

  loadProfile(): Observable<User> {
    return this.http.get<{ user: User }>(`${this.baseUrl}/me`).pipe(
      map((res) => res.user),
      tap((user) => this._user.set(user)),
    );
  }

  updateUserName(name: string): void {
    this._user.update((user) => user ? { ...user, name } : user);
  }

  logout(): void {
    this.storage.clear();
    this._token.set(null);
    this._user.set(null);
  }

  private startSession(res: AuthResponse): void {
    this.storage.set(res.token);
    this._token.set(res.token);
    this._user.set(res.user);
  }
}
