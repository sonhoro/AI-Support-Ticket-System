import { NextResponse, type NextRequest } from 'next/server'
import type { User, UserRole } from '@/lib/types/ticket'
import { getUserByEmail, getUserById } from '@/lib/mock/store'

export const MOCK_SESSION_COOKIE = 'mock-session'

export interface SessionPayload {
  userId: string
  email: string
  fullName: string
  role: UserRole
  token: string
  expiresAt: string
}

export function sanitizeUser(user: User) {
  const { password: _password, ...safeUser } = user
  return safeUser
}

export function createMockSession(user: User): SessionPayload {
  return {
    userId: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    token: `mock-${user.id}-${Date.now()}`,
    expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 7).toISOString(),
  }
}

export function encodeSession(session: SessionPayload) {
  return Buffer.from(JSON.stringify(session)).toString('base64')
}

export function decodeSession(raw: string | undefined): SessionPayload | null {
  if (!raw) return null

  try {
    const decoded = Buffer.from(raw, 'base64').toString('utf8')
    const session = JSON.parse(decoded) as SessionPayload
    return session
  } catch {
    return null
  }
}

export function setMockSession(response: NextResponse, user: User) {
  const session = createMockSession(user)
  response.cookies.set(MOCK_SESSION_COOKIE, encodeSession(session), {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  })
  return session
}

export function clearMockSession(response: NextResponse) {
  response.cookies.delete(MOCK_SESSION_COOKIE)
}

export function getUserFromCookieString(rawCookie?: string): User | null {
  if (!rawCookie) return null

  const decoded = decodeSession(rawCookie)
  if (!decoded) return null

  const user = getUserById(decoded.userId)
  return user ?? null
}

export function getCurrentUserFromCookies(cookies: { get: (name: string) => { value: string } | undefined }) {
  const cookie = cookies.get(MOCK_SESSION_COOKIE)?.value
  return getUserFromCookieString(cookie)
}

export function getAuthenticatedUser(request: NextRequest): User | null {
  const cookie = request.cookies.get(MOCK_SESSION_COOKIE)?.value
  return getUserFromCookieString(cookie)
}

export function authenticateUser(email: string, password: string) {
  const user = getUserByEmail(email)
  if (!user) return null
  if (user.password !== password) return null
  return user
}
