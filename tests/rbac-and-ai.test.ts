import { describe, expect, it } from 'vitest'
import { canCommentTicket, canDeleteTicket, canUpdateTicket, canViewTicket } from '@/lib/auth/rbac'
import {
  CreateCommentSchema,
  CreateTicketSchema,
  N8nInboundSchema,
  UpdateTicketSchema,
} from '@/lib/validations/ticket'
import { analyzeTicketWithAI, runHeuristicAnalysis } from '@/lib/services/ai-analysis'

describe('RBAC permissions', () => {
  const admin = { id: 'u-admin', role: 'admin' as const }
  const agent = { id: 'u-agent', role: 'agent' as const }
  const owner = { id: 'u-user', role: 'user' as const }
  const otherUser = { id: 'u-other', role: 'user' as const }
  const ticket = { createdBy: 'u-user', assignedTo: 'u-agent' }

  it('allows owner, agent, and admin to view/comment, blocks unrelated users', () => {
    expect(canViewTicket(owner, ticket)).toBe(true)
    expect(canViewTicket(agent, ticket)).toBe(true)
    expect(canViewTicket(admin, ticket)).toBe(true)
    expect(canViewTicket(otherUser, ticket)).toBe(false)
    expect(canCommentTicket(otherUser, ticket)).toBe(false)
  })

  it('restricts ticket updates for regular users to open/closed on their own ticket', () => {
    expect(canUpdateTicket(owner, ticket, { status: 'closed' })).toBe(true)
    expect(canUpdateTicket(owner, ticket, { priority: 'critical' })).toBe(false)
    expect(canUpdateTicket(owner, ticket, { assignedTo: 'u-admin' })).toBe(false)
    expect(canUpdateTicket(agent, ticket, { priority: 'critical', status: 'in_progress' })).toBe(true)
    expect(canUpdateTicket(otherUser, ticket, { status: 'closed' })).toBe(false)
  })

  it('allows only admins and owners to delete tickets', () => {
    expect(canDeleteTicket(admin, ticket)).toBe(true)
    expect(canDeleteTicket(owner, ticket)).toBe(true)
    expect(canDeleteTicket(agent, ticket)).toBe(false)
    expect(canDeleteTicket(otherUser, ticket)).toBe(false)
  })
})

describe('Zod validations', () => {
  it('validates CreateTicketSchema', () => {
    expect(
      CreateTicketSchema.safeParse({
        title: 'Error en factura',
        description: 'No puedo descargar mi factura mensual desde ayer en el portal.',
        priority: 'high',
      }).success
    ).toBe(true)

    expect(
      CreateTicketSchema.safeParse({ title: 'Hi', description: 'Too short' }).success
    ).toBe(false)
  })

  it('requires at least one valid field in UpdateTicketSchema', () => {
    expect(UpdateTicketSchema.safeParse({}).success).toBe(false)
    expect(UpdateTicketSchema.safeParse({ status: 'resolved' }).success).toBe(true)
    expect(UpdateTicketSchema.safeParse({ status: 'invalid' }).success).toBe(false)
  })

  it('rejects empty comments and malformed n8n events', () => {
    expect(CreateCommentSchema.safeParse({ message: '   ' }).success).toBe(false)
    expect(
      N8nInboundSchema.safeParse({
        event: 'ticket.update',
        ticketId: 't-1',
        ticketUpdate: { status: 'not_a_real_status' },
      }).success
    ).toBe(false)
  })
})

describe('AI analysis service', () => {
  it('classifies billing and security tickets accurately', () => {
    const billing = runHeuristicAnalysis('Error de cobro', 'Mi factura mensual fue rechazada por la tarjeta.')
    expect(billing.classification).toBe('billing')

    const security = runHeuristicAnalysis('Intento de acceso sospechoso', 'Se detectó fuerza bruta en producción.')
    expect(security.classification).toBe('urgent')
    expect(security.riskLevel).toBe('critical')
  })

  it('returns transparent fallback metadata when ANTHROPIC_API_KEY is missing', async () => {
    const prevKey = process.env.ANTHROPIC_API_KEY
    delete process.env.ANTHROPIC_API_KEY

    try {
      const response = await analyzeTicketWithAI({
        title: 'API caída en producción',
        description: 'Todos los endpoints están devolviendo error 500 desde hace 10 minutos.',
      })
      expect(response.isFallback).toBe(true)
      expect(response.provider).toBe('heuristic')
      expect(response.result.suggestions.length).toBeGreaterThan(0)
    } finally {
      if (prevKey !== undefined) {
        process.env.ANTHROPIC_API_KEY = prevKey
      }
    }
  })
})
