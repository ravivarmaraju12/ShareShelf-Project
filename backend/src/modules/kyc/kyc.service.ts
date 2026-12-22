import fs from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { env } from '../../config/env';
import { KYC_STATUS } from '../../common/constants';
import { BadRequest, NotFound } from '../../common/errors';
import { detectImageType } from '../../common/image-type';
import { kycRepository, toPublicKyc } from './kyc.repository';
import { KycInput } from './kyc.schema';

const storageDir = path.resolve(env.KYC_STORAGE_DIR);

const MIME_BY_EXT: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
};

async function removeFile(fileName: string): Promise<void> {
  try {
    await fs.unlink(path.join(storageDir, path.basename(fileName)));
  } catch (err: any) {
    if (err?.code !== 'ENOENT') console.error('Could not delete KYC file', err);
  }
}

export const kycService = {
  async submit(userId: number, input: KycInput, file?: Express.Multer.File) {
    if (!file) throw BadRequest('Identity document image is required');

    const type = detectImageType(file.buffer);
    if (!type) throw BadRequest('Document must be a JPEG or PNG image');

    const existing = await kycRepository.findByUserId(userId);
    const fileName = `${randomUUID()}.${type.ext}`;

    await fs.mkdir(storageDir, { recursive: true });
    await fs.writeFile(path.join(storageDir, fileName), file.buffer, {
      flag: 'wx',
      mode: 0o600,
    });

    try {
      await kycRepository.upsert({
        user_id: userId,
        ...input,
        document_path: fileName,
        status: KYC_STATUS.VERIFIED,
      });
    } catch (err) {
      await removeFile(fileName);
      throw err;
    }

    if (existing) await removeFile(existing.document_path);

    const saved = (await kycRepository.findByUserId(userId))!;
    return toPublicKyc(saved);
  },

  async getStatus(userId: number) {
    const row = await kycRepository.findByUserId(userId);
    if (!row) return { status: 'NOT_SUBMITTED' as const };
    return toPublicKyc(row);
  },

  async getDocument(userId: number) {
    const row = await kycRepository.findByUserId(userId);
    if (!row) throw NotFound('No document submitted');

    const fileName = path.basename(row.document_path);
    const filePath = path.join(storageDir, fileName);

    try {
      await fs.access(filePath);
    } catch {
      throw NotFound('Document file is missing');
    }

    const contentType = MIME_BY_EXT[path.extname(fileName)] ?? 'application/octet-stream';
    return { filePath, contentType };
  },
};