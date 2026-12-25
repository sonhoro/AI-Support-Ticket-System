import { NextRequest, NextResponse } from 'next/server'
import { getAuthenticatedUser, sanitizeUser } from '@/lib/mock/auth'

export async function GET(request: NextRequest) {
  const user = await getAuthenticatedUser(request)
  if (!user) {
    return NextResponse.json({ error: 'No autenticado.' }, { status: 401 })
  }

  return NextResponse.json({ user: sanitizeUser(user) })
}
