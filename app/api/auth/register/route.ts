import { NextRequest, NextResponse } from 'next/server'
import { createUser, getUserByEmail } from '@/lib/mock/store'
import { sanitizeUser, setMockSession } from '@/lib/mock/auth'
import { RegisterSchema } from '@/lib/validations/ticket'

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null)
  const parsed = RegisterSchema.safeParse(body)

  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Datos inválidos.', details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    )
  }

  const { fullName, email, password } = parsed.data

  if (getUserByEmail(email)) {
    return NextResponse.json({ error: 'Este email ya está registrado.' }, { status: 409 })
  }

  const user = createUser({ fullName, email, password, role: 'user' })
  if (!user) {
    return NextResponse.json({ error: 'No se pudo crear el usuario.' }, { status: 500 })
  }

  const response = NextResponse.json({ user: sanitizeUser(user) }, { status: 201 })
  await setMockSession(response, user, request)
  return response
}
