import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

/** Secret box bound to APP_SECRET: AES-256-GCM, used for every credential stored in the database. */
export type Vault = ReturnType<typeof createVault>;

/** A keyed fingerprint of a low-entropy secret (a recovery code): it cannot be tested offline without APP_SECRET. */
const macWith = (macKey: Buffer) => (value: string): string => createHmac('sha256', macKey).update(value).digest('hex');

export function createVault(appSecret: string) {
  // Changing this salt makes every secret already stored unreadable.
  const key = scryptSync(appSecret, 'saras/vault/v1', 32);
  return {
    mac: macWith(scryptSync(appSecret, 'saras/recovery/v1', 32)),
    seal(value: unknown): string {
      const iv = randomBytes(12);
      const cipher = createCipheriv('aes-256-gcm', key, iv);
      const ct = Buffer.concat([cipher.update(JSON.stringify(value), 'utf8'), cipher.final()]);
      return Buffer.concat([iv, cipher.getAuthTag(), ct]).toString('base64');
    },
    open<T>(sealed: string): T {
      const buf = Buffer.from(sealed, 'base64');
      const decipher = createDecipheriv('aes-256-gcm', key, buf.subarray(0, 12));
      decipher.setAuthTag(buf.subarray(12, 28));
      const pt = Buffer.concat([decipher.update(buf.subarray(28)), decipher.final()]);
      return JSON.parse(pt.toString('utf8')) as T;
    },
  };
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, 64);
  return `scrypt$${salt.toString('base64')}$${hash.toString('base64')}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [scheme, salt, hash] = String(stored).split('$');
  if (scheme !== 'scrypt' || !salt || !hash) return false;
  const expected = Buffer.from(hash, 'base64');
  const actual = scryptSync(password, Buffer.from(salt, 'base64'), expected.length);
  return timingSafeEqual(actual, expected);
}

/** One-way fingerprint of a high-entropy token, so the token itself is never stored. */
export const tokenHash = (token: unknown): string => createHash('sha256').update(String(token)).digest('hex');

export const randomToken = (bytes = 32): string => randomBytes(bytes).toString('base64url');
