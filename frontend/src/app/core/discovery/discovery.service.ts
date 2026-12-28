import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { DiscoveryCategory, DiscoveryItemDetail, DiscoveryPage, DiscoverySearch } from '../models/discovery.model';

@Injectable({ providedIn: 'root' })
export class DiscoveryService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/discovery`;

  categories(): Observable<DiscoveryCategory[]> {
    return this.http.get<{ categories: DiscoveryCategory[] }>(`${this.baseUrl}/categories`)
      .pipe(map(({ categories }) => categories));
  }

  search(body: DiscoverySearch): Observable<DiscoveryPage> {
    return this.http.post<DiscoveryPage>(`${this.baseUrl}/items/search`, body);
  }

  get(id: number): Observable<DiscoveryItemDetail> {
    return this.http
      .get<{ item: DiscoveryItemDetail }>(`${this.baseUrl}/items/${id}`)
      .pipe(map((res) => res.item));
  }
}
