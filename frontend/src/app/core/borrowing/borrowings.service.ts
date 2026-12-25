import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Borrowing } from '../models/borrowing.model';

@Injectable({ providedIn: 'root' })
export class BorrowingsService {
  private readonly http = inject(HttpClient);

  list(role: 'borrowed' | 'lent'): Observable<Borrowing[]> {
    return this.http
      .get<{ borrowings: Borrowing[] }>(`${environment.apiUrl}/borrowings`, { params: { role } })
      .pipe(map((r) => r.borrowings));
  }
}
