import { NextResponse, type NextRequest } from 'next/server'
import type { SafeUser, User } from '@/lib/types/ticket'
import { getUserByEmail, getUserById } from '@/lib/mock/store'
import { hashPassword, verifyPassword } from '@/lib/security/password'
import {
  createSessionPayload,
  SESSION_COOKIE_NAME,
  signSessionToken,
  verifySessionToken,
  type SessionPayload,
} from '@/lib/auth/session'

export const MOCK_SESSION_COOKIE = SESSION_COOKIE_NAME

export type { SessionPayload }

export function sanitizeUser(user: User): SafeUser {
  const { password: _password, ...safeUser } = user
  return safeUser
}

function shouldUseSecureCookie(request?: NextRequest): boolean {
  if (!request) {
    return process.env.VERCEL === '1'
  }
  const forwardedProto = request.headers.get('x-forwarded-proto')
  if (forwardedProto) return forwardedProto === 'https'
  return request.nextUrl.protocol === 'https:'
}

export async function setMockSession(
  response: NextResponse,
  user: User,
  request?: NextRequest
): Promise<SessionPayload> {
  const session = createSessionPayload(user)
  const signedToken = await signSessionToken(session)

  response.cookies.set(SESSION_COOKIE_NAME, signedToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: shouldUseSecureCookie(request),
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  })

  return session
}

export function clearMockSession(response: NextResponse): void {
  response.cookies.set(SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  })
}

export async function getUserFromCookieString(rawCookie?: string): Promise<User | null> {
  const session = await verifySessionToken(rawCookie)
  if (!session) return null

  const user = getUserById(session.userId)
  if (user) return user

  // Graceful fallback for stateless serverless instances when a newly registered
  // user's signed cookie is valid on a different cold instance.
  return {
    id: session.userId,
    email: session.email,
    fullName: session.fullName,
    role: session.role,
    password: '',
    avatarUrl: null,
    createdAt: session.issuedAt,
  }
}

export async function getCurrentUserFromCookies(cookies: {
  get: (name: string) => { value: string } | undefined
}): Promise<User | null> {
  const cookie = cookies.get(SESSION_COOKIE_NAME)?.value
  return getUserFromCookieString(cookie)
}

export async function getAuthenticatedUser(request: NextRequest): Promise<User | null> {
  const cookie = request.cookies.get(SESSION_COOKIE_NAME)?.value
  return getUserFromCookieString(cookie)
}

export function authenticateUser(email: string, password: string): User | null {
  const user = getUserByEmail(email)
  if (!user) return null

  // Stored passwords are scrypt hashes ("salt:key").
  if (user.password.includes(':')) {
    return verifyPassword(password, user.password) ? user : null
  }

  // Defensive upgrade path if a raw seed password is ever encountered.
  const hashed = hashPassword(user.password)
  return verifyPassword(password, hashed) ? user : null
}
