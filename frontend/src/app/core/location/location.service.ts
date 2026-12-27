import { Injectable } from '@angular/core';
import { LatLng } from '../models/location.model';

export type LocationErrorReason = 'unsupported' | 'denied' | 'unavailable' | 'timeout';

export class LocationError extends Error {
  constructor(
    readonly reason: LocationErrorReason,
    message: string,
  ) {
    super(message);
  }
}

export const round6 = (n: number) => Math.round(n * 1_000_000) / 1_000_000;

function toLocationError(err: GeolocationPositionError): LocationError {
  switch (err.code) {
    case err.PERMISSION_DENIED:
      return new LocationError(
        'denied',
        'Location permission was denied. Search for a place instead.',
      );
    case err.TIMEOUT:
      return new LocationError(
        'timeout',
        'Finding your location took too long. Try again or search for a place.',
      );
    default:
      return new LocationError(
        'unavailable',
        'Your location is not available right now. Search for a place instead.',
      );
  }
}

@Injectable({ providedIn: 'root' })
export class LocationService {
  getCurrent(): Promise<LatLng> {
    return new Promise((resolve, reject) => {
      if (!('geolocation' in navigator)) {
        reject(
          new LocationError(
            'unsupported',
            'Your browser does not support location. Search for a place instead.',
          ),
        );
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => resolve({ lat: round6(pos.coords.latitude), lng: round6(pos.coords.longitude) }),
        (err) => reject(toLocationError(err)),
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
      );
    });
  }
}
