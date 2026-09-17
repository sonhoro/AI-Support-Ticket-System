import { NextResponse, type NextRequest } from 'next/server'
import { decodeSession, MOCK_SESSION_COOKIE } from '@/lib/mock/auth'
import { getUserById } from '@/lib/mock/store'

const PUBLIC_ROUTES = ['/', '/login', '/register', '/auth/callback']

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

export async function middleware(request: NextRequest) {
  const response = NextResponse.next({ request })
  const { pathname } = request.nextUrl

  if (pathname.startsWith('/api/')) {
    return response
  }

  const cookieValue = request.cookies.get(MOCK_SESSION_COOKIE)?.value
  const session = decodeSession(cookieValue)
  const user = session ? getUserById(session.userId) : null
  const isPublicRoute = PUBLIC_ROUTES.some(route => pathname === route)

  if (!user && !isPublicRoute) {
    const loginUrl = request.nextUrl.clone()
    loginUrl.pathname = '/login'
    loginUrl.searchParams.set('redirectTo', pathname)
    return NextResponse.redirect(loginUrl)
  }

  if (user && (pathname === '/login' || pathname === '/register')) {
    const dashboardUrl = request.nextUrl.clone()
    dashboardUrl.pathname = '/dashboard'
    return NextResponse.redirect(dashboardUrl)
  }

  if (user) {
    const requiredRoles = getRequiredRoles(pathname)
    if (requiredRoles && !requiredRoles.includes(user.role)) {
      const unauthorizedUrl = request.nextUrl.clone()
      unauthorizedUrl.pathname = '/unauthorized'
      return NextResponse.redirect(unauthorizedUrl)
    }

    response.headers.set('x-user-role', user.role)
    response.headers.set('x-user-id', user.id)
  }

  return response
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}