import { NextResponse, type NextRequest } from 'next/server'
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/auth/session'

const PUBLIC_ROUTES = ['/', '/login', '/register', '/auth/callback', '/unauthorized']

const ROLE_PROTECTED_ROUTES: Record<string, string[]> = {
  '/dashboard/admin': ['admin'],
  '/dashboard': ['user', 'agent', 'admin'],
}

function getRequiredRoles(pathname: string): string[] | null {
  const match = Object.keys(ROLE_PROTECTED_ROUTES)
    .sort((a, b) => b.length - a.length)
    .find(route => pathname.startsWith(route))

  return match ? ROLE_PROTECTED_ROUTES[match] : null
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  // API routes enforce authentication and RBAC directly and return structured JSON errors.
  if (pathname.startsWith('/api/')) {
    return NextResponse.next()
  }

  const rawCookie = request.cookies.get(SESSION_COOKIE_NAME)?.value
  const session = await verifySessionToken(rawCookie)
  const isPublicRoute = PUBLIC_ROUTES.some(route => pathname === route)

  if (!session && !isPublicRoute) {
    const loginUrl = request.nextUrl.clone()
    loginUrl.pathname = '/login'
    loginUrl.searchParams.set('redirectTo', pathname)
    return NextResponse.redirect(loginUrl)
  }

  if (session && (pathname === '/login' || pathname === '/register')) {
    const dashboardUrl = request.nextUrl.clone()
    dashboardUrl.pathname = '/dashboard'
    return NextResponse.redirect(dashboardUrl)
  }

  const requestHeaders = new Headers(request.headers)
  if (session) {
    const requiredRoles = getRequiredRoles(pathname)
    if (requiredRoles && !requiredRoles.includes(session.role)) {
      const unauthorizedUrl = request.nextUrl.clone()
      unauthorizedUrl.pathname = '/unauthorized'
      return NextResponse.redirect(unauthorizedUrl)
    }

    requestHeaders.set('x-user-role', session.role)
    requestHeaders.set('x-user-id', session.userId)
  }

  return NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  })
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
