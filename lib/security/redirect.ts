/**
 * Validates that a redirect target is a safe internal relative path.
 * Prevents open-redirect vulnerabilities (e.g. //evil.com, https://evil.com, /\evil.com).
 */
export function getSafeRedirectPath(
  raw: string | null | undefined,
  fallback = '/dashboard'
): string {
  if (!raw || typeof raw !== 'string') return fallback

  const trimmed = raw.trim()
  if (!trimmed.startsWith('/')) return fallback
  if (trimmed.startsWith('//') || trimmed.startsWith('/\\')) return fallback
  if (/[\u0000-\u001f\u007f]/.test(trimmed)) return fallback

  try {
    const parsed = new URL(trimmed, 'http://localhost')
    if (parsed.origin !== 'http://localhost') return fallback
    return `${parsed.pathname}${parsed.search}${parsed.hash}`
  } catch {
    return fallback
  }
}
