export type KycStatusValue = 'NOT_SUBMITTED' | 'PENDING' | 'VERIFIED';

export interface KycStatus {
  status: KycStatusValue;
  full_name?: string;
  phone_number?: string;
  identity_type?: string;
  submitted_at?: string;
}

// Must match IDENTITY_TYPES in backend/src/common/constants.ts exactly.
export const IDENTITY_TYPE_OPTIONS = [
  { value: 'AADHAAR', label: 'Aadhaar card' },
  { value: 'PAN', label: 'PAN card' },
  { value: 'PASSPORT', label: 'Passport' },
  { value: 'DRIVING_LICENSE', label: 'Driving licence' },
  { value: 'VOTER_ID', label: 'Voter ID' },
  { value: 'NATIONAL_ID', label: 'National ID' },
  { value: 'OTHER', label: 'Other' },
] as const;

// Must match MAX_UPLOAD_MB on the backend (default 5).
export const KYC_MAX_FILE_MB = 5;
export const KYC_ALLOWED_TYPES = ['image/jpeg', 'image/png'];
