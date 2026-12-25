import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { BorrowingRequest, NewBorrowingRequest, RequestStatus } from '../models/borrowing.model';

@Injectable({ providedIn: 'root' })
export class BorrowingRequestsService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/borrowing-requests`;

  create(body: NewBorrowingRequest): Observable<BorrowingRequest> {
    return this.http.post<{ request: BorrowingRequest }>(this.baseUrl, body).pipe(map((r) => r.request));
  }

  listSent(status?: RequestStatus): Observable<BorrowingRequest[]> {
    return this.http
      .get<{ requests: BorrowingRequest[] }>(`${this.baseUrl}/sent`, { params: status ? { status } : {} })
      .pipe(map((r) => r.requests));
  }

  listReceived(status?: RequestStatus): Observable<BorrowingRequest[]> {
    return this.http
      .get<{ requests: BorrowingRequest[] }>(`${this.baseUrl}/received`, { params: status ? { status } : {} })
      .pipe(map((r) => r.requests));
  }

  approve(id: number): Observable<BorrowingRequest> {
    return this.http.patch<{ request: BorrowingRequest }>(`${this.baseUrl}/${id}/approve`, {}).pipe(map((r) => r.request));
  }

  reject(id: number, note?: string): Observable<BorrowingRequest> {
    return this.http
      .patch<{ request: BorrowingRequest }>(`${this.baseUrl}/${id}/reject`, note ? { note } : {})
      .pipe(map((r) => r.request));
  }

  cancel(id: number): Observable<BorrowingRequest> {
    return this.http.patch<{ request: BorrowingRequest }>(`${this.baseUrl}/${id}/cancel`, {}).pipe(map((r) => r.request));
  }
}
