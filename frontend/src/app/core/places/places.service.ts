import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Place } from '../models/place.model';

@Injectable({ providedIn: 'root' })
export class PlacesService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/places`;

  search(q: string): Observable<Place[]> {
    return this.http.post<{ places: Place[] }>(`${this.url}/search`, { q })
      .pipe(map(({ places }) => places));
  }

  reverse(lat: number, lng: number): Observable<Place | null> {
    return this.http.post<{ place: Place | null }>(`${this.url}/reverse`, { lat, lng })
      .pipe(map(({ place }) => place));
  }
}
