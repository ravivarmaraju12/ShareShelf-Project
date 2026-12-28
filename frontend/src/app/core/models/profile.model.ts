import { LatLng } from './location.model';

export interface Profile {
  name: string;
  email: string;
  phone: string | null;
  location: (LatLng & { label: string | null }) | null;
  location_updated_at: string | null;
  created_at: string;
}

export type ProfileDetails = Omit<Profile, 'location'>;

export interface ProfileDetailsUpdate {
  name: string;
}
