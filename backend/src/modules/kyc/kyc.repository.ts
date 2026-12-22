import { db } from '../../config/db';
import { IdentityType, KycStatus } from '../../common/constants';

export interface KycRow {
  id: number;
  user_id: number;
  full_name: string;
  phone_number: string;
  identity_type: IdentityType;
  document_path: string;
  status: KycStatus;
  submitted_at: Date;
}

export type PublicKyc = Pick<
  KycRow,
  'status' | 'full_name' | 'phone_number' | 'identity_type' | 'submitted_at'
>;

export interface SaveKyc {
  user_id: number;
  full_name: string;
  phone_number: string;
  identity_type: IdentityType;
  document_path: string;
  status: KycStatus;
}

export const kycRepository = {
  findByUserId(userId: number) {
    return db<KycRow>('kyc_verifications').where({ user_id: userId }).first();
  },

  async upsert(data: SaveKyc): Promise<void> {
    await db('kyc_verifications')
      .insert({ ...data, submitted_at: db.fn.now() })
      .onConflict('user_id')
      .merge();
  },
};

export const toPublicKyc = ({
  status,
  full_name,
  phone_number,
  identity_type,
  submitted_at,
}: KycRow): PublicKyc => ({ status, full_name, phone_number, identity_type, submitted_at });