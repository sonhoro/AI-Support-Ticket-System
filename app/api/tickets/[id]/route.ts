import { NextRequest, NextResponse } from 'next/server'
import { getAuthenticatedUser, sanitizeUser } from '@/lib/mock/auth'
import { canDeleteTicket, canUpdateTicket, canViewTicket } from '@/lib/auth/rbac'
import { UpdateTicketSchema } from '@/lib/validations/ticket'
import { dispatchN8nEvent } from '@/lib/services/n8n'
import {
  deleteTicket,
  getCategories,
  getTicketById,
  getUserById,
  updateTicket,
} from '@/lib/mock/store'

function serializeTicket(ticket: NonNullable<ReturnType<typeof getTicketById>>) {
  const category = getCategories().find(item => item.id === ticket.categoryId) ?? null
  const assigneeRaw = ticket.assignedTo ? getUserById(ticket.assignedTo) ?? null : null
  const assignee = assigneeRaw ? sanitizeUser(assigneeRaw) : null

  return {
    ...ticket,
    category,
    assignee,
    comments: ticket.comments,
  }
}

export async function GET(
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

  if (!canViewTicket(user, ticket)) {
    return NextResponse.json({ error: 'No tienes permisos para ver este ticket.' }, { status: 403 })
  }

  return NextResponse.json({ ticket: serializeTicket(ticket) })
}

export async function PATCH(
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

  const body = await request.json().catch(() => null)
  const parsed = UpdateTicketSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Datos inválidos.', details: parsed.error.flatten().fieldErrors },
      { status: 422 }
    )
  }

  if (!canUpdateTicket(user, ticket, parsed.data)) {
    return NextResponse.json(
      { error: 'No tienes permisos para realizar esta modificación.' },
      { status: 403 }
    )
  }

  const previousStatus = ticket.status
  const updated = updateTicket(id, {
    ...(parsed.data.status !== undefined ? { status: parsed.data.status } : {}),
    ...(parsed.data.priority !== undefined ? { priority: parsed.data.priority } : {}),
    ...(parsed.data.assignedTo !== undefined ? { assignedTo: parsed.data.assignedTo } : {}),
  })

  if (!updated) {
    return NextResponse.json({ error: 'No se pudo actualizar el ticket.' }, { status: 500 })
  }

  if (parsed.data.status && parsed.data.status !== previousStatus) {
    void dispatchN8nEvent({
      event: 'ticket.status.changed',
      timestamp: new Date().toISOString(),
      ticketId: updated.id,
      userId: user.id,
      riskLevel: updated.aiAnalysis?.riskLevel,
      classification: updated.aiAnalysis?.classification,
      metadata: {
        fromStatus: previousStatus,
        toStatus: updated.status,
      },
    })
  }

  return NextResponse.json({ ticket: serializeTicket(updated) })
}

export async function DELETE(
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

  if (!canDeleteTicket(user, ticket)) {
    return NextResponse.json({ error: 'No tienes permisos para eliminar este ticket.' }, { status: 403 })
  }

  const deleted = deleteTicket(id)
  if (!deleted) {
    return NextResponse.json({ error: 'No se pudo eliminar el ticket.' }, { status: 500 })
  }

  return NextResponse.json({ ok: true, deletedId: id })
}
