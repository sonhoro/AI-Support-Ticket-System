import { NextRequest, NextResponse } from 'next/server'
import { createUser, getUserByEmail } from '@/lib/mock/store'
import { sanitizeUser, setMockSession } from '@/lib/mock/auth'

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null)
  const fullName = typeof body?.fullName === 'string' ? body.fullName.trim() : ''
  const email = typeof body?.email === 'string' ? body.email.trim() : ''
  const password = typeof body?.password === 'string' ? body.password : ''

  if (!fullName || !email || !password) {
    return NextResponse.json({ error: 'Faltan campos obligatorios.' }, { status: 400 })
  }

  if (password.length < 8) {
    return NextResponse.json({ error: 'La contraseña debe tener al menos 8 caracteres.' }, { status: 400 })
  }

  if (getUserByEmail(email)) {
    return NextResponse.json({ error: 'Este email ya está registrado.' }, { status: 409 })
  }

  const user = createUser({ fullName, email, password, role: 'user' })
  if (!user) {
    return NextResponse.json({ error: 'No se pudo crear el usuario.' }, { status: 500 })
  }

  const response = NextResponse.json({ user: sanitizeUser(user) }, { status: 201 })
  setMockSession(response, user)
  return response
}
