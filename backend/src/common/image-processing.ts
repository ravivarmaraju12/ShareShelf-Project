import sharp from 'sharp';
import { BadRequest } from './errors';

const MAX_SIDE_PX = 1600;
const MAX_INPUT_PIXELS = 40_000_000;

// Re-encodes any JPEG or PNG as a resized JPEG. sharp drops all metadata (EXIF, GPS)
// unless asked to keep it, so the output never contains the photographer's location.
export async function normalizeToJpeg(input: Buffer): Promise<Buffer> {
  try {
    return await sharp(input, { limitInputPixels: MAX_INPUT_PIXELS })
      .rotate() // apply the camera orientation first, because the metadata is dropped afterwards
      .resize({ width: MAX_SIDE_PX, height: MAX_SIDE_PX, fit: 'inside', withoutEnlargement: true })
      .flatten({ background: '#ffffff' }) // PNG transparency becomes white
      .jpeg({ quality: 82 })
      .toBuffer();
  } catch {
    throw BadRequest('Image could not be processed');
  }
}
