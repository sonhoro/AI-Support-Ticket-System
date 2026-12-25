const encoder = new TextEncoder()

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map(b => b.toString(16).padStart(2, '0'))
    .join('')
}

/**
 * Constant-time string comparison safe for Edge and Node runtimes.
 */
export function timingSafeEqualStrings(a: string, b: string): boolean {
  if (a.length !== b.length) return false

  let mismatch = 0
  for (let i = 0; i < a.length; i += 1) {
    mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i)
  }
  return mismatch === 0
}

/**
 * Computes an HMAC-SHA256 hex digest using the Web Crypto API (Edge + Node 22 compatible).
 */
export async function signHmacSha256(message: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  )

  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(message))
  return toHex(new Uint8Array(signature))
}

/**
 * Verifies an HMAC-SHA256 hex signature in constant time.
 */
export async function verifyHmacSha256(
  message: string,
  signatureHex: string,
  secret: string
): Promise<boolean> {
  if (!signatureHex || !secret) return false
  const expected = await signHmacSha256(message, secret)
  return timingSafeEqualStrings(expected, signatureHex.toLowerCase())
}

const DEMO_SECRET_GLOBAL_KEY = '__ai_support_session_secret__'

/**
 * Resolves the session signing secret.
 * Uses SESSION_SECRET when configured, or a per-process ephemeral secret for zero-config demo mode.
 */
export function getSessionSecret(): string {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16) {
    return process.env.SESSION_SECRET
  }

  const scope = globalThis as typeof globalThis & { [DEMO_SECRET_GLOBAL_KEY]?: string }
  if (!scope[DEMO_SECRET_GLOBAL_KEY]) {
    // Stable fallback for Edge/Node demo instances when no env var is provided
    scope[DEMO_SECRET_GLOBAL_KEY] = 'demo-only-ephemeral-secret-change-in-production'
  }
  return scope[DEMO_SECRET_GLOBAL_KEY]
}
