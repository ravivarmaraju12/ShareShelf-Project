import { db } from '../../config/db';

export interface UserRow {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  phone: string | null;
  account_status: 'ACTIVE' | 'SUSPENDED';
  created_at: Date;
}

export type PublicUser = Omit<UserRow, 'password_hash'>;

interface LocationRow {
  id: number;
  location_latitude: string | number | null;
  location_longitude: string | number | null;
}

interface ProfileRow extends LocationRow {
  name: string;
  email: string;
  phone: string | null;
  created_at: Date;
  location_label: string | null;
  location_updated_at: Date | null;
}

function toLocation(row: Omit<LocationRow, 'id'> | undefined) {
  if (!row || row.location_latitude === null || row.location_longitude === null) return null;
  return { lat: Number(row.location_latitude), lng: Number(row.location_longitude) };
}

export interface NewUser {
  name: string;
  email: string;
  password_hash: string;
  phone?: string | null;
}

const authColumns = ['id', 'name', 'email', 'password_hash', 'phone', 'account_status', 'created_at'] as const;

export const usersRepository = {
  findByEmail(email: string) {
    return db<UserRow>('users').where({ email }).first(...authColumns);
  },

  findById(id: number) {
    return db<UserRow>('users').where({ id }).first(...authColumns);
  },

  async findProfile(id: number) {
    const row = await db<ProfileRow>('users as u')
      .leftJoin('kyc_verifications as k', 'k.user_id', 'u.id')
      .where('u.id', id)
      .first(
        'u.name', 'u.email', 'k.phone_number as phone', 'u.created_at', 'u.location_updated_at',
        'u.location_latitude', 'u.location_longitude', 'u.location_label',
      );
    if (!row) return undefined;
    const location = toLocation(row);
    return {
      name: row.name,
      email: row.email,
      phone: row.phone,
      location: location ? { ...location, label: row.location_label } : null,
      location_updated_at: row.location_updated_at,
      created_at: row.created_at,
    };
  },

  updateDetails(id: number, { name }: { name: string }) {
    return db<ProfileRow>('users').where({ id }).update({ name });
  },

  updateLocation(id: number, lat: number, lng: number, label: string | null) {
    return db('users').where({ id }).update({
      location_latitude: lat,
      location_longitude: lng,
      location_label: label,
      location_updated_at: db.fn.now(),
    });
  },

  async findLocation(id: number) {
    const row = await db<LocationRow>('users').where({ id })
      .first('location_latitude', 'location_longitude');
    return toLocation(row);
  },

  async create(data: NewUser): Promise<number> {
    const [id] = await db('users').insert(data);
    return id;
  },
};

export const toPublicUser = ({ password_hash, ...rest }: UserRow): PublicUser => rest;