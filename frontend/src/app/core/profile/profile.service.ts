import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Profile, ProfileDetails, ProfileDetailsUpdate } from '../models/profile.model';

@Injectable({ providedIn: 'root' })
export class ProfileService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/profile`;

  get() {
    return this.http.get<{ profile: Profile }>(this.url).pipe(map(({ profile }) => profile));
  }

  updateDetails(body: ProfileDetailsUpdate) {
    return this.http.put<{ profile: ProfileDetails }>(this.url, body)
      .pipe(map(({ profile }) => profile));
  }

  saveLocation(lat: number, lng: number, label: string | null) {
    const name = label?.trim();
    const body = name ? { lat, lng, label: name } : { lat, lng };
    return this.http.put<{ profile: Profile }>(`${this.url}/location`, body)
      .pipe(map(({ profile }) => profile));
  }
}
