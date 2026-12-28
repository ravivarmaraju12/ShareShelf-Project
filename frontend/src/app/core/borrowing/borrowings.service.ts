import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Borrowing } from '../models/borrowing.model';

@Injectable({ providedIn: 'root' })
export class BorrowingsService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/borrowings`;

  list(role: 'borrowed' | 'lent'): Observable<Borrowing[]> {
    return this.http
      .get<{ borrowings: Borrowing[] }>(this.url, { params: { role } })
      .pipe(map((r) => r.borrowings));
  }

  markReturned(id: number): Observable<Borrowing> {
    return this.http.patch<{ borrowing: Borrowing }>(`${this.url}/${id}/return`, {})
      .pipe(map((r) => r.borrowing));
  }

  confirmReturn(id: number): Observable<Borrowing> {
    return this.http.patch<{ borrowing: Borrowing }>(`${this.url}/${id}/confirm-return`, {})
      .pipe(map((r) => r.borrowing));
  }
}
