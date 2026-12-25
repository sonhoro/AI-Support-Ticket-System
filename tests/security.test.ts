import { describe, expect, it } from 'vitest'
import { getSafeRedirectPath } from '@/lib/security/redirect'
import { hashPassword, verifyPassword } from '@/lib/security/password'
import { signHmacSha256, timingSafeEqualStrings, verifyHmacSha256 } from '@/lib/security/hmac'
import { createSessionPayload, signSessionToken, verifySessionToken } from '@/lib/auth/session'

describe('Security helpers', () => {
  describe('getSafeRedirectPath', () => {
    it('allows safe relative paths', () => {
      expect(getSafeRedirectPath('/dashboard/tickets')).toBe('/dashboard/tickets')
      expect(getSafeRedirectPath('/dashboard/tickets?page=2')).toBe('/dashboard/tickets?page=2')
    })

    it('blocks open redirects', () => {
      expect(getSafeRedirectPath('https://evil.com')).toBe('/dashboard')
      expect(getSafeRedirectPath('//evil.com')).toBe('/dashboard')
      expect(getSafeRedirectPath('/\\evil.com')).toBe('/dashboard')
      expect(getSafeRedirectPath(null, '/login')).toBe('/login')
    })
  })

  describe('password hashing (scrypt)', () => {
    it('hashes and verifies matching passwords', () => {
      const hash = hashPassword('super-secret-123')
      expect(hash).toContain(':')
      expect(hash).not.toContain('super-secret-123')
      expect(verifyPassword('super-secret-123', hash)).toBe(true)
      expect(verifyPassword('wrong-password', hash)).toBe(false)
    })
  })

  describe('HMAC-SHA256 & constant-time comparison', () => {
    it('signs and verifies valid digests', async () => {
      const sig = await signHmacSha256('hello-world', 'my-secret-key-1234')
      expect(await verifyHmacSha256('hello-world', sig, 'my-secret-key-1234')).toBe(true)
      expect(await verifyHmacSha256('tampered', sig, 'my-secret-key-1234')).toBe(false)
      expect(timingSafeEqualStrings('abc', 'abc')).toBe(true)
      expect(timingSafeEqualStrings('abc', 'abd')).toBe(false)
      expect(timingSafeEqualStrings('abc', 'abcd')).toBe(false)
    })
  })

  describe('Signed session tokens', () => {
    const secret = 'unit-test-session-secret-0001'

    it('accepts valid signed tokens and rejects tampered ones', async () => {
      const payload = createSessionPayload({
        id: 'u-user',
        email: 'user@demo.com',
        fullName: 'Ana User',
        role: 'user',
      })

      const token = await signSessionToken(payload, secret)
      const verified = await verifySessionToken(token, secret)
      expect(verified?.userId).toBe('u-user')
      expect(verified?.role).toBe('user')

      const [, sig] = token.split('.')
      const forgedPayload = Buffer.from(JSON.stringify({ ...payload, role: 'admin' })).toString('base64url')
      expect(await verifySessionToken(`${forgedPayload}.${sig}`, secret)).toBeNull()
    })

    it('rejects expired tokens', async () => {
      const payload = createSessionPayload({
        id: 'u-user',
        email: 'user@demo.com',
        fullName: 'Ana User',
        role: 'user',
      })
      payload.expiresAt = new Date(Date.now() - 10_000).toISOString()
      const token = await signSessionToken(payload, secret)
      expect(await verifySessionToken(token, secret)).toBeNull()
    })
  })
})
