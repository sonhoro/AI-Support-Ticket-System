import type { Ticket, UserRole } from '@/lib/types/ticket'

export interface AuthPrincipal {
  id: string
  role: UserRole
}

export function isStaffRole(role: UserRole): boolean {
  return role === 'admin' || role === 'agent'
}

export function canAccessAdmin(role: UserRole): boolean {
  return role === 'admin'
}

export function canViewTicket(user: AuthPrincipal, ticket: Pick<Ticket, 'createdBy' | 'assignedTo'>): boolean {
  if (isStaffRole(user.role)) return true
  return ticket.createdBy === user.id || ticket.assignedTo === user.id
}

export function canCommentTicket(user: AuthPrincipal, ticket: Pick<Ticket, 'createdBy' | 'assignedTo'>): boolean {
  return canViewTicket(user, ticket)
}

export function canUpdateTicket(
  user: AuthPrincipal,
  ticket: Pick<Ticket, 'createdBy' | 'assignedTo'>,
  patch: { status?: string; priority?: string; assignedTo?: string | null }
): boolean {
  if (isStaffRole(user.role)) return true

  // Regular users may only close/reopen their own ticket, never reassign or change priority.
  if (ticket.createdBy !== user.id) return false
  if (patch.assignedTo !== undefined || patch.priority !== undefined) return false
  if (patch.status !== undefined && patch.status !== 'open' && patch.status !== 'closed') return false
  return true
}

export function canDeleteTicket(user: AuthPrincipal, ticket: Pick<Ticket, 'createdBy'>): boolean {
  if (user.role === 'admin') return true
  return ticket.createdBy === user.id
}
