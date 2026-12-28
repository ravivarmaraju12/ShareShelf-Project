import { readFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import type { ConnectionOptions } from 'mysql2';

// TypeScript emits this module at the root of dist, but the PEM stays outside dist.
const backendDir = basename(__dirname) === 'dist' ? resolve(__dirname, '..') : __dirname;
const publicKeyPath = resolve(backendDir, 'certificates', 'mysql-public-key.pem');

export function mysqlConnection(
  settings: Pick<ConnectionOptions, 'host' | 'port' | 'user' | 'password' | 'database'>,
) {
  return {
    ...settings,
    serverPublicKey: readFileSync(publicKeyPath),
    allowPublicKeyRetrieval: false,
  };
}
