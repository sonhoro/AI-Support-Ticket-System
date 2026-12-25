import { NextRequest, NextResponse } from 'next/server'
import { getAuthenticatedUser } from '@/lib/mock/auth'
import { canCommentTicket } from '@/lib/auth/rbac'
import { CreateCommentSchema } from '@/lib/validations/ticket'
import { addComment, getTicketById } from '@/lib/mock/store'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthenticatedUser(request)
  if (!user) {
    return NextResponse.json({ error: 'No autorizado.' }, { status: 401 })
  }

  const { id } = await params
  const ticket = getTicketById(id)
  if (!ticket) {
    return NextResponse.json({ error: 'Ticket no encontrado.' }, { status: 404 })
  }

  if (!canCommentTicket(user, ticket)) {
    return NextResponse.json({ error: 'No tienes permisos para comentar este ticket.' }, { status: 403 })
  }

  const body = await request.json().catch(() => null)
  const parsed = CreateCommentSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'El comentario no es válido.', details: parsed.error.flatten().fieldErrors },
      { status: 422 }
    )
  }

  const comment = addComment(id, user.id, parsed.data.message)
  return NextResponse.json({ comment }, { status: 201 })
}
