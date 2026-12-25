import { NextRequest, NextResponse } from 'next/server'
import { analyzeTicketWithAI } from '@/lib/services/ai-analysis'
import { dispatchN8nEvent } from '@/lib/services/n8n'
import { CreateTicketSchema, TicketQuerySchema } from '@/lib/validations/ticket'
import { getAuthenticatedUser, sanitizeUser } from '@/lib/mock/auth'
import { canDeleteTicket, canViewTicket } from '@/lib/auth/rbac'
import {
  addNotification,
  createTicket,
  deleteTicket,
  getCategories,
  getTicketById,
  getTickets,
  getUserById,
  updateTicket,
} from '@/lib/mock/store'

function normalizeTicket(ticket: ReturnType<typeof getTickets>[number]) {
  const category = getCategories().find(item => item.id === ticket.categoryId) ?? null
  const assigneeRaw = ticket.assignedTo ? getUserById(ticket.assignedTo) ?? null : null
  const assignee = assigneeRaw ? sanitizeUser(assigneeRaw) : null

  return {
    id: ticket.id,
    title: ticket.title,
    status: ticket.status,
    priority: ticket.priority,
    created_at: ticket.createdAt,
    updated_at: ticket.updatedAt,
    categories: category ? { id: category.id, name: category.name, color: category.color } : null,
    profiles: assignee
      ? { id: assignee.id, full_name: assignee.fullName, avatar_url: assignee.avatarUrl ?? null }
      : null,
    ai_analyses: ticket.aiAnalysis
      ? [{
          risk_level: ticket.aiAnalysis.riskLevel,
          classification: ticket.aiAnalysis.classification,
          summary: ticket.aiAnalysis.summary,
          created_at: ticket.aiAnalysis.createdAt,
        }]
      : [],
  }
}

export async function GET(request: NextRequest) {
  const user = await getAuthenticatedUser(request)
  if (!user) {
    return NextResponse.json({ error: 'No autorizado.' }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const parsedQuery = TicketQuerySchema.safeParse({
    status: searchParams.get('status') || undefined,
    priority: searchParams.get('priority') || undefined,
    search: searchParams.get('search') || undefined,
    page: searchParams.get('page') || undefined,
    pageSize: searchParams.get('pageSize') || undefined,
  })

  if (!parsedQuery.success) {
    return NextResponse.json(
      { error: 'Parámetros de consulta inválidos.', details: parsedQuery.error.flatten().fieldErrors },
      { status: 400 }
    )
  }

  const { status, priority, search, page, pageSize } = parsedQuery.data
  const searchLower = search?.toLowerCase()

  const filtered = getTickets().filter(ticket => {
    if (!canViewTicket(user, ticket)) return false
    if (status && ticket.status !== status) return false
    if (priority && ticket.priority !== priority) return false
    if (searchLower) {
      const matchesTitle = ticket.title.toLowerCase().includes(searchLower)
      const matchesDesc = ticket.description.toLowerCase().includes(searchLower)
      if (!matchesTitle && !matchesDesc) return false
    }
    return true
  })

  const total = filtered.length
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const safePage = Math.min(page, totalPages)
  const offset = (safePage - 1) * pageSize
  const paginated = filtered.slice(offset, offset + pageSize)

  return NextResponse.json({
    tickets: paginated.map(normalizeTicket),
    pagination: {
      page: safePage,
      pageSize,
      total,
      totalPages,
    },
  })
}

export async function POST(request: NextRequest) {
  const user = await getAuthenticatedUser(request)
  if (!user) {
    return NextResponse.json({ error: 'No autorizado. Debes iniciar sesión.' }, { status: 401 })
  }

  const body = await request.json().catch(() => null)
  const parsed = CreateTicketSchema.safeParse(body)

  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Datos inválidos', details: parsed.error.flatten().fieldErrors },
      { status: 422 }
    )
  }

  const { title, description, category_id, priority } = parsed.data

  const ticket = createTicket({
    title,
    description,
    categoryId: category_id ?? null,
    priority,
    createdBy: user.id,
    status: 'open',
    assignedTo: user.role === 'admin' ? user.id : null,
  })

  const aiResult = await analyzeTicketWithAI({ title, description })

  const ticketWithAnalysis = updateTicket(ticket.id, {
    aiAnalysis: {
      id: `ai-${Date.now()}`,
      classification: aiResult.result.classification,
      riskLevel: aiResult.result.riskLevel,
      summary: aiResult.result.summary,
      suggestions: aiResult.result.suggestions,
      isFallback: aiResult.isFallback,
      provider: aiResult.provider,
      createdAt: new Date().toISOString(),
    },
  })

  const persistedTicket = ticketWithAnalysis ?? ticket

  if (aiResult.result.riskLevel === 'critical' || priority === 'critical') {
    addNotification({
      userId: 'u-admin',
      title: `Escalado automático: ${persistedTicket.title}`,
      message: aiResult.result.summary,
      type: 'critical',
      priority: 'critical',
    })

    // Fire-and-forget escalation webhook to n8n when configured
    void dispatchN8nEvent({
      event: 'ticket.escalation.critical',
      timestamp: new Date().toISOString(),
      ticketId: persistedTicket.id,
      userId: user.id,
      riskLevel: aiResult.result.riskLevel,
      classification: aiResult.result.classification,
      summary: aiResult.result.summary,
      metadata: {
        priority: persistedTicket.priority,
        provider: aiResult.provider,
        isFallback: aiResult.isFallback,
      },
    })
  }

  return NextResponse.json(
    {
      ticket: {
        id: persistedTicket.id,
        title: persistedTicket.title,
        status: persistedTicket.status,
        priority: persistedTicket.priority,
        created_at: persistedTicket.createdAt,
      },
      analysis: {
        summary: aiResult.result.summary,
        classification: aiResult.result.classification,
        suggestions: aiResult.result.suggestions,
        riskLevel: aiResult.result.riskLevel,
        isFallback: aiResult.isFallback,
      },
    },
    { status: 201 }
  )
}

export async function DELETE(request: NextRequest) {
  const user = await getAuthenticatedUser(request)
  if (!user) {
    return NextResponse.json({ error: 'No autorizado.' }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const ticketId = searchParams.get('id')
  if (!ticketId) {
    return NextResponse.json({ error: 'Ticket no válido.' }, { status: 400 })
  }

  const existing = getTicketById(ticketId)
  if (!existing) {
    return NextResponse.json({ error: 'Ticket no encontrado.' }, { status: 404 })
  }

  if (!canDeleteTicket(user, existing)) {
    return NextResponse.json({ error: 'No tienes permisos para eliminar este ticket.' }, { status: 403 })
  }

  const deleted = deleteTicket(ticketId)
  if (!deleted) {
    return NextResponse.json({ error: 'No se pudo eliminar el ticket.' }, { status: 500 })
  }

  return NextResponse.json({ ok: true, deletedId: ticketId, remaining: getTickets().length })
}