import type { UserRole } from '@/lib/types/ticket'
import { getSessionSecret, signHmacSha256, verifyHmacSha256 } from '@/lib/security/hmac'

export const SESSION_COOKIE_NAME = 'ai-support-session'
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7 // 7 days

export interface SessionPayload {
  userId: string
  email: string
  fullName: string
  role: UserRole
  issuedAt: string
  expiresAt: string
}

function toBase64Url(input: string): string {
  const bytes = new TextEncoder().encode(input)
  let binary = ''
  for (const byte of bytes) {
    binary += String.fromCharCode(byte)
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(input: string): string | null {
  try {
    const padded = input.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((input.length + 3) % 4)
    const binary = atob(padded)
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i)
    }
    return new TextDecoder().decode(bytes)
  } catch {
    return null
  }
}

export function createSessionPayload(user: {
  id: string
  email: string
  fullName: string
  role: UserRole
}): SessionPayload {
  const now = Date.now()
  return {
    userId: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    issuedAt: new Date(now).toISOString(),
    expiresAt: new Date(now + SESSION_TTL_MS).toISOString(),
  }
}

/**
 * Produces a signed cookie token: "<base64url(payload)>.<hmacSha256Hex>"
 */
export async function signSessionToken(
  session: SessionPayload,
  secret = getSessionSecret()
): Promise<string> {
  const encoded = toBase64Url(JSON.stringify(session))
  const signature = await signHmacSha256(encoded, secret)
  return `${encoded}.${signature}`
}

/**
 * Verifies the HMAC-SHA256 signature and expiration of a session token.
 * Safe to run in both Edge middleware and Node route handlers.
 */
export async function verifySessionToken(
  rawToken: string | undefined,
  secret = getSessionSecret()
): Promise<SessionPayload | null> {
  if (!rawToken) return null

  const parts = rawToken.split('.')
  if (parts.length !== 2) return null

  const [encoded, signature] = parts
  if (!encoded || !signature) return null

  const isValid = await verifyHmacSha256(encoded, signature, secret)
  if (!isValid) return null

  const json = fromBase64Url(encoded)
  if (!json) return null

  try {
    const parsed = JSON.parse(json) as Partial<SessionPayload>
    if (
      typeof parsed.userId !== 'string' ||
      typeof parsed.email !== 'string' ||
      typeof parsed.fullName !== 'string' ||
      (parsed.role !== 'admin' && parsed.role !== 'agent' && parsed.role !== 'user') ||
      typeof parsed.expiresAt !== 'string'
    ) {
      return null
    }

    const expiresMs = new Date(parsed.expiresAt).getTime()
    if (Number.isNaN(expiresMs) || expiresMs <= Date.now()) {
      return null
    }

    return parsed as SessionPayload
  } catch {
    return null
  }
}
