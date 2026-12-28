export interface ImageType {
  ext: 'jpg' | 'png';
  mime: 'image/jpeg' | 'image/png';
}

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

export function detectImageType(buf: Buffer): ImageType | null {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { ext: 'jpg', mime: 'image/jpeg' };
  }
  if (buf.length >= 8 && PNG_SIGNATURE.every((byte, i) => buf[i] === byte)) {
    return { ext: 'png', mime: 'image/png' };
  }
  return null;
}