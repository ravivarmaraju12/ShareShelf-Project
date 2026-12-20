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

export interface NewUser {
  name: string;
  email: string;
  password_hash: string;
  phone?: string | null;
}

export const usersRepository = {
  findByEmail(email: string) {
    return db<UserRow>('users').where({ email }).first();
  },

  findById(id: number) {
    return db<UserRow>('users').where({ id }).first();
  },

  async create(data: NewUser): Promise<number> {
    const [id] = await db('users').insert(data);
    return id;
  },
};

export const toPublicUser = ({ password_hash, ...rest }: UserRow): PublicUser => rest;