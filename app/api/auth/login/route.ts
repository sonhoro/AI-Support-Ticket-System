import { NextRequest, NextResponse } from 'next/server'
import { authenticateUser, sanitizeUser, setMockSession } from '@/lib/mock/auth'

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null)
  const email = typeof body?.email === 'string' ? body.email.trim() : ''
  const password = typeof body?.password === 'string' ? body.password : ''

  if (!email || !password) {
    return NextResponse.json({ error: 'Email y contraseña son obligatorios.' }, { status: 400 })
  }

  const user = authenticateUser(email, password)
  if (!user) {
    return NextResponse.json({ error: 'Credenciales inválidas.' }, { status: 401 })
  }

  const response = NextResponse.json({ user: sanitizeUser(user) })
  setMockSession(response, user)
  return response
}
