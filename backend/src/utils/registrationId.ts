import crypto from 'node:crypto';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateRegistrationId(date: Date = new Date()): string {
  const year = date.getUTCFullYear();
  const bytes = crypto.randomBytes(6);
  let suffix = '';

  for (let i = 0; i < bytes.length; i += 1) {
    suffix += ALPHABET[bytes[i] % ALPHABET.length];
  }

  return `REG-${year}-${suffix}`;
}
