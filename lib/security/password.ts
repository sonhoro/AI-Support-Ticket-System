import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'

const KEY_LENGTH = 64

/**
 * Hashes a password with a per-user random salt using scrypt.
 * Format: "<saltHex>:<derivedKeyHex>"
 */
export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex')
  const derived = scryptSync(password, salt, KEY_LENGTH).toString('hex')
  return `${salt}:${derived}`
}

/**
 * Verifies a password against a stored scrypt hash in constant time.
 */
export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(':')
  if (!salt || !keyHex) return false

  try {
    const derived = scryptSync(password, salt, KEY_LENGTH)
    const stored = Buffer.from(keyHex, 'hex')
    if (derived.length !== stored.length) return false
    return timingSafeEqual(derived, stored)
  } catch {
    return false
  }
}
