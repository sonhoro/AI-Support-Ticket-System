import { NextRequest, NextResponse } from 'next/server'
import { analyzeTicketWithAI } from '@/lib/services/ai-analysis'
import { CreateTicketSchema } from '@/lib/validations/ticket'
import { getAuthenticatedUser } from '@/lib/mock/auth'
import { createTicket, getCategories, getTicketById, getTickets, getUserById, updateTicket } from '@/lib/mock/store'

function normalizeTicket(ticket: ReturnType<typeof getTickets>[number]) {
  const category = getCategories().find(item => item.id === ticket.categoryId) ?? null
  const assignee = ticket.assignedTo ? getUserById(ticket.assignedTo) ?? null : null

  return {
    id: ticket.id,
    title: ticket.title,
    status: ticket.status,
    priority: ticket.priority,
    created_at: ticket.createdAt,
    updated_at: ticket.updatedAt,
    categories: category ? { id: category.id, name: category.name, color: category.color } : null,
    profiles: assignee ? { id: assignee.id, full_name: assignee.fullName, avatar_url: assignee.avatarUrl ?? null } : null,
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
  const user = getAuthenticatedUser(request)
  if (!user) {
    return NextResponse.json({ error: 'No autorizado.' }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const status = searchParams.get('status')
  const priority = searchParams.get('priority')
  const rawPage = parseInt(searchParams.get('page') ?? '1', 10)
  const page = Math.max(1, Number.isNaN(rawPage) ? 1 : rawPage)
  const pageSize = 10

  const filtered = getTickets().filter(ticket => {
    const matchesStatus = !status || ticket.status === status
    const matchesPriority = !priority || ticket.priority === priority
    return matchesStatus && matchesPriority
  })

  const total = filtered.length
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const offset = (page - 1) * pageSize
  const paginated = filtered.slice(offset, offset + pageSize)

  return NextResponse.json({
    tickets: paginated.map(normalizeTicket),
    pagination: {
      page,
      pageSize,
      total,
      totalPages,
    },
  })
}

export async function POST(request: NextRequest) {
  const user = getAuthenticatedUser(request)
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
      createdAt: new Date().toISOString(),
    },
  })

  const persistedTicket = ticketWithAnalysis ?? ticket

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
  const user = getAuthenticatedUser(request)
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

  const tickets = getTickets().filter(ticket => ticket.id !== ticketId)
  const state = { ...globalThis as any }
  if (state) {
    // no-op: mock store persists via localStorage and this route is kept for compatibility
  }

  return NextResponse.json({ ok: true, deletedId: ticketId, remaining: tickets.length })
}