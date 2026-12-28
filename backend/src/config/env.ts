import 'dotenv/config';
import { z } from 'zod';

const schema = z.object({
    PORT: z.coerce.number().default(4000),
    DB_HOST: z.string(),
    DB_PORT: z.coerce.number().default(3306),
    DB_USER: z.string(),
    DB_PASSWORD: z.string(),
    DB_NAME: z.string(),
    CORS_ORIGIN: z.string(),
    JWT_SECRET: z.string().min(32),
    JWT_EXPIRES_IN: z.string().default('1d'),
    KYC_STORAGE_DIR: z.string().default('storage/kyc'),
    ITEM_IMAGE_DIR: z.string().default('storage/items'),
    MAX_UPLOAD_MB: z.coerce.number().positive().default(5),
    GEOCODER_BASE_URL: z.string().url().default('https://nominatim.openstreetmap.org'),
    GEOCODER_USER_AGENT: z.string().min(5).default('ShareShelf/1.0 (learning project)'),
    // Comma-separated ISO country codes to prefer, for example "in". An empty string means worldwide.
    GEOCODER_COUNTRY_CODES: z.string().default('in'),
});

export const env = schema.parse(process.env);