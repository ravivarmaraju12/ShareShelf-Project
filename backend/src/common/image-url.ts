import path from 'node:path';
import { ITEM_IMAGE_URL_PREFIX } from './constants';

// Turns a stored file name into the path the browser requests. basename() protects against odd values.
export const itemImageUrl = (fileName: string): string =>
  `${ITEM_IMAGE_URL_PREFIX}/${path.basename(fileName)}`;
