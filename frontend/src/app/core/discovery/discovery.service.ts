import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { DiscoveryItemDetail, DiscoveryPage, DiscoverySearch } from '../models/discovery.model';

@Injectable({ providedIn: 'root' })
export class DiscoveryService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/discovery/items`;

  search(body: DiscoverySearch): Observable<DiscoveryPage> {
    return this.http.post<DiscoveryPage>(`${this.baseUrl}/search`, body);
  }

  get(id: number): Observable<DiscoveryItemDetail> {
    return this.http
      .get<{ item: DiscoveryItemDetail }>(`${this.baseUrl}/${id}`)
      .pipe(map((res) => res.item));
  }
}
