import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AvailabilityStatus, Item, ItemImage, ItemInput } from '../models/item.model';

@Injectable({ providedIn: 'root' })
export class ItemsService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/items`;

  list(): Observable<Item[]> {
    return this.http.get<{ items: Item[] }>(this.baseUrl).pipe(map((res) => res.items));
  }

  get(id: number): Observable<Item> {
    return this.http.get<{ item: Item }>(`${this.baseUrl}/${id}`).pipe(map((res) => res.item));
  }

  create(body: ItemInput): Observable<Item> {
    return this.http.post<{ item: Item }>(this.baseUrl, body).pipe(map((res) => res.item));
  }

  update(id: number, body: ItemInput): Observable<Item> {
    return this.http.put<{ item: Item }>(`${this.baseUrl}/${id}`, body).pipe(map((res) => res.item));
  }

  setAvailability(id: number, status: Exclude<AvailabilityStatus, 'BORROWED'>): Observable<Item> {
    return this.http
      .patch<{ item: Item }>(`${this.baseUrl}/${id}/availability`, { availability_status: status })
      .pipe(map((res) => res.item));
  }

  remove(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }

  uploadImage(id: number, file: File): Observable<ItemImage> {
    // Do NOT set a Content-Type header: the browser must add the multipart boundary.
    const body = new FormData();
    body.append('image', file);
    return this.http
      .post<{ image: ItemImage }>(`${this.baseUrl}/${id}/images`, body)
      .pipe(map((res) => res.image));
  }

  deleteImage(id: number, imageId: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}/images/${imageId}`);
  }

  imageUrl(path: string): string {
    return `${environment.filesUrl}${path}`;
  }
}
