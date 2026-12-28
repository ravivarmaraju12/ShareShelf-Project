export const KYC_STATUS = {
  PENDING: 'PENDING',
  VERIFIED: 'VERIFIED',
} as const;

export type KycStatus = (typeof KYC_STATUS)[keyof typeof KYC_STATUS];

export const IDENTITY_TYPES = [
  'AADHAAR',
  'PAN',
  'PASSPORT',
  'DRIVING_LICENSE',
  'VOTER_ID',
  'NATIONAL_ID',
  'OTHER',
] as const;

export type IdentityType = (typeof IDENTITY_TYPES)[number];

export const ITEM_CONDITIONS = ['NEW', 'LIKE_NEW', 'GOOD', 'FAIR', 'WORN'] as const;
export type ItemCondition = (typeof ITEM_CONDITIONS)[number];

export const AVAILABILITY_STATUS = {
  AVAILABLE: 'AVAILABLE',
  UNAVAILABLE: 'UNAVAILABLE',
  BORROWED: 'BORROWED',
} as const;

export type AvailabilityStatus = (typeof AVAILABILITY_STATUS)[keyof typeof AVAILABILITY_STATUS];

// The owner can only choose between these two. BORROWED is set by the system.
export const OWNER_SETTABLE_AVAILABILITY = ['AVAILABLE', 'UNAVAILABLE'] as const;

export const MAX_IMAGES_PER_ITEM = 5;
export const MAX_PRICE_PER_DAY = 100000;

export const ITEM_IMAGE_URL_PREFIX = '/files/items';

export const REQUEST_STATUSES = ['PENDING', 'APPROVED', 'REJECTED', 'CANCELLED'] as const;
export type RequestStatus = (typeof REQUEST_STATUSES)[number];
export const REQUEST_STATUS = {
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
  CANCELLED: 'CANCELLED',
} as const;

export const BORROWING_STATUS = {
  ACTIVE: 'ACTIVE',
  RETURN_PENDING: 'RETURN_PENDING',
  COMPLETED: 'COMPLETED',
} as const;
export const BORROWING_STATUSES = [
  BORROWING_STATUS.ACTIVE, BORROWING_STATUS.RETURN_PENDING, BORROWING_STATUS.COMPLETED,
] as const;
export type BorrowingStatus = (typeof BORROWING_STATUSES)[number];

export const MAX_REQUEST_MESSAGE = 500;
export const MAX_RESPONSE_NOTE = 255;