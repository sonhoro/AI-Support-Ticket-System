import { NextRequest, NextResponse } from 'next/server'
import { getAuthenticatedUser } from '@/lib/mock/auth'
import { addComment, getTicketById } from '@/lib/mock/store'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = getAuthenticatedUser(request)
  if (!user) {
    return NextResponse.json({ error: 'No autorizado.' }, { status: 401 })
  }

  const { id } = await params
  const body = await request.json().catch(() => null)
  const message = typeof body?.message === 'string' ? body.message.trim() : ''

  if (!getTicketById(id)) {
    return NextResponse.json({ error: 'Ticket no encontrado.' }, { status: 404 })
  }

  if (!message) {
    return NextResponse.json({ error: 'El comentario no puede estar vacío.' }, { status: 400 })
  }

  const comment = addComment(id, user.id, message)
  return NextResponse.json({ comment }, { status: 201 })
}
