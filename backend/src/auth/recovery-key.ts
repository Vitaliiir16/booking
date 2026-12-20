import { randomBytes } from 'node:crypto';

const KEY_BYTES = 16;
const KEY_HEX_LENGTH = KEY_BYTES * 2;

export interface GeneratedRecoveryKey {
  /** What the user sees: 8 groups of 4 upper-case hex characters. */
  shown: string;
  /** What is hashed and compared: the same 32 characters without the dashes. */
  hashInput: string;
}

/** A new key: 128 random bits from the operating system's CSPRNG. */
export function generateRecoveryKey(): GeneratedRecoveryKey {
  const hashInput = randomBytes(KEY_BYTES).toString('hex').toUpperCase();
  return { shown: hashInput.match(/.{4}/g)!.join('-'), hashInput };
}

/**
 * The hash input of a key a person typed or pasted: any case, with or without dashes or
 * spaces between the groups. Returns null for anything that is not exactly 32 hex characters,
 * so a malformed key is refused before it can touch an account.
 */
export function canonicalRecoveryKey(input: unknown): string | null {
  if (typeof input !== 'string') return null;
  const compact = input.replace(/[\s-]/g, '').toUpperCase();
  return compact.length === KEY_HEX_LENGTH && /^[0-9A-F]+$/.test(compact)
    ? compact
    : null;
}
