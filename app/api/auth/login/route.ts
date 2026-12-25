import { NextRequest, NextResponse } from 'next/server'
import { authenticateUser, sanitizeUser, setMockSession } from '@/lib/mock/auth'
import { LoginSchema } from '@/lib/validations/ticket'

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null)
  const parsed = LoginSchema.safeParse(body)

  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Datos inválidos.', details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    )
  }

  const user = authenticateUser(parsed.data.email, parsed.data.password)
  if (!user) {
    return NextResponse.json({ error: 'Credenciales inválidas.' }, { status: 401 })
  }

  const response = NextResponse.json({ user: sanitizeUser(user) })
  await setMockSession(response, user, request)
  return response
}
