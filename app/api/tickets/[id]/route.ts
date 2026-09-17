import { NextRequest, NextResponse } from 'next/server'
import { getAuthenticatedUser } from '@/lib/mock/auth'
import { getCategories, getTicketById, getUserById, updateTicket } from '@/lib/mock/store'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = getAuthenticatedUser(request)
  if (!user) {
    return NextResponse.json({ error: 'No autorizado.' }, { status: 401 })
  }

  const { id } = await params
  const ticket = getTicketById(id)
  if (!ticket) {
    return NextResponse.json({ error: 'Ticket no encontrado.' }, { status: 404 })
  }

  const category = getCategories().find(item => item.id === ticket.categoryId) ?? null
  const assignee = ticket.assignedTo ? getUserById(ticket.assignedTo) ?? null : null

  return NextResponse.json({
    ticket: {
      ...ticket,
      category,
      assignee,
      comments: ticket.comments,
    },
  })
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = getAuthenticatedUser(request)
  if (!user) {
    return NextResponse.json({ error: 'No autorizado.' }, { status: 401 })
  }

  const { id } = await params
  const body = await request.json().catch(() => null)
  const ticket = getTicketById(id)

  if (!ticket) {
    return NextResponse.json({ error: 'Ticket no encontrado.' }, { status: 404 })
  }

  const updated = updateTicket(id, {
    status: body?.status ?? ticket.status,
    priority: body?.priority ?? ticket.priority,
    assignedTo: body?.assignedTo ?? ticket.assignedTo,
  })

  return NextResponse.json({ ticket: updated ?? ticket })
}
