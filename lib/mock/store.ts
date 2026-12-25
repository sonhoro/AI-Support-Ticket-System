import type { Category, Comment, Notification, Ticket, TicketPriority, TicketStatus, User } from '@/lib/types/ticket'
import { baseTickets, mockCategories, mockNotifications, mockUsers } from '@/lib/mock/data'
import { hashPassword } from '@/lib/security/password'

const STORAGE_KEY = 'ai-support-ticket-system-mock-v1'
const GLOBAL_STORE_KEY = '__ai_support_mock_store_v1__'

export type MockStoreState = {
  users: User[]
  categories: Category[]
  tickets: Ticket[]
  notifications: Notification[]
}

const defaultState: MockStoreState = {
  users: mockUsers,
  categories: mockCategories,
  tickets: baseTickets,
  notifications: mockNotifications,
}

function getGlobalStoreState(): MockStoreState {
  const globalScope = globalThis as typeof globalThis & {
    [GLOBAL_STORE_KEY]?: MockStoreState
  }

  if (!globalScope[GLOBAL_STORE_KEY]) {
    globalScope[GLOBAL_STORE_KEY] = {
      ...defaultState,
      users: defaultState.users.map(user => ({
        ...user,
        password: user.password.includes(':') ? user.password : hashPassword(user.password),
      })),
      categories: [...defaultState.categories],
      tickets: structuredClone(defaultState.tickets),
      notifications: [...defaultState.notifications],
    }
  }

  return globalScope[GLOBAL_STORE_KEY]
}

let memoryState: MockStoreState = getGlobalStoreState()

function safeReadStorage(): MockStoreState | null {
  if (typeof window === 'undefined') return null

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    return JSON.parse(raw) as MockStoreState
  } catch {
    return null
  }
}

function persistState(state: MockStoreState) {
  memoryState = state
  ;(globalThis as typeof globalThis & { [GLOBAL_STORE_KEY]?: MockStoreState })[GLOBAL_STORE_KEY] = state
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  }
}

export function hydrateMockStore() {
  const saved = safeReadStorage()
  if (saved) {
    memoryState = saved
    ;(globalThis as typeof globalThis & { [GLOBAL_STORE_KEY]?: MockStoreState })[GLOBAL_STORE_KEY] = saved
  } else {
    persistState(memoryState)
  }
}

export function getMockStore(): MockStoreState {
  const saved = safeReadStorage()
  if (saved) {
    memoryState = saved
    ;(globalThis as typeof globalThis & { [GLOBAL_STORE_KEY]?: MockStoreState })[GLOBAL_STORE_KEY] = saved
  } else {
    memoryState = getGlobalStoreState()
  }
  return memoryState
}

export function getUsers(): User[] {
  return getMockStore().users
}

export function getCategories(): Category[] {
  return getMockStore().categories
}

export function getUserByEmail(email: string): User | undefined {
  return getMockStore().users.find(user => user.email.toLowerCase() === email.toLowerCase())
}

export function getUserById(userId: string): User | undefined {
  return getMockStore().users.find(user => user.id === userId)
}

export function createUser(input: { fullName: string; email: string; password: string; role?: User['role'] }): User | null {
  const state = getMockStore()

  if (state.users.some(user => user.email.toLowerCase() === input.email.toLowerCase())) {
    return null
  }

  const user: User = {
    id: `u-${Date.now()}`,
    fullName: input.fullName,
    email: input.email.trim(),
    password: input.password,
    role: input.role ?? 'user',
    avatarUrl: null,
    createdAt: new Date().toISOString(),
  }

  state.users.push(user)
  persistState(state)
  return user
}

export function getTickets(): Ticket[] {
  return [...getMockStore().tickets].sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
}

export function getTicketById(ticketId: string): Ticket | undefined {
  return getMockStore().tickets.find(ticket => ticket.id === ticketId)
}

export function createTicket(input: {
  title: string
  description: string
  categoryId?: string | null
  priority: TicketPriority
  createdBy: string
  status?: TicketStatus
  assignedTo?: string | null
}): Ticket {
  const state = getMockStore()
  const createdAt = new Date().toISOString()
  const ticket: Ticket = {
    id: `t-${Date.now()}`,
    title: input.title,
    description: input.description,
    status: input.status ?? 'open',
    priority: input.priority,
    categoryId: input.categoryId ?? null,
    createdBy: input.createdBy,
    assignedTo: input.assignedTo ?? null,
    createdAt,
    updatedAt: createdAt,
    comments: [],
    aiAnalysis: null,
  }

  state.tickets.unshift(ticket)
  persistState(state)
  return ticket
}

export function updateTicket(ticketId: string, patch: Partial<Ticket>): Ticket | undefined {
  const state = getMockStore()
  const index = state.tickets.findIndex(ticket => ticket.id === ticketId)

  if (index === -1) {
    return undefined
  }

  const current = state.tickets[index]
  state.tickets[index] = {
    ...current,
    ...patch,
    updatedAt: new Date().toISOString(),
  }

  persistState(state)
  return state.tickets[index]
}

export function addComment(ticketId: string, userId: string, message: string): Comment | null {
  const state = getMockStore()
  const ticket = state.tickets.find(item => item.id === ticketId)
  if (!ticket) return null

  const user = state.users.find(item => item.id === userId)
  const comment: Comment = {
    id: `c-${Date.now()}`,
    ticketId,
    userId,
    authorName: user?.fullName ?? 'Unknown user',
    message,
    createdAt: new Date().toISOString(),
  }

  ticket.comments.push(comment)
  ticket.updatedAt = new Date().toISOString()
  persistState(state)
  return comment
}

export function getMetrics() {
  const tickets = getTickets()
  const byStatus = {
    open: tickets.filter(item => item.status === 'open').length,
    in_progress: tickets.filter(item => item.status === 'in_progress').length,
    resolved: tickets.filter(item => item.status === 'resolved').length,
    closed: tickets.filter(item => item.status === 'closed').length,
  }

  const byPriority = {
    low: tickets.filter(item => item.priority === 'low').length,
    medium: tickets.filter(item => item.priority === 'medium').length,
    high: tickets.filter(item => item.priority === 'high').length,
    critical: tickets.filter(item => item.priority === 'critical').length,
  }

  const resolvedTickets = tickets.filter(item => item.status === 'resolved' || item.status === 'closed')
  const totalResolutionMs = resolvedTickets.reduce((sum, ticket) => {
    const created = new Date(ticket.createdAt).getTime()
    const updated = new Date(ticket.updatedAt).getTime()
    return sum + Math.max(updated - created, 0)
  }, 0)

  const avgResolutionHours = resolvedTickets.length > 0
    ? (totalResolutionMs / resolvedTickets.length) / (1000 * 60 * 60)
    : 0

  return {
    total: tickets.length,
    byStatus,
    byPriority,
    avgResolutionHours: Number(avgResolutionHours.toFixed(1)),
    active: tickets.filter(item => item.status !== 'resolved' && item.status !== 'closed').length,
    urgent: tickets.filter(item => item.priority === 'critical' || item.aiAnalysis?.riskLevel === 'critical').length,
  }
}

export function getNotificationsForUser(userId: string): Notification[] {
  return getMockStore().notifications.filter(item => item.userId === userId)
}

export function deleteTicket(ticketId: string): boolean {
  const state = getMockStore()
  const initialLength = state.tickets.length
  state.tickets = state.tickets.filter(ticket => ticket.id !== ticketId)
  if (state.tickets.length === initialLength) {
    return false
  }
  persistState(state)
  return true
}

export function addNotification(input: Omit<Notification, 'id' | 'read' | 'createdAt'>): Notification {
  const state = getMockStore()
  const notification: Notification = {
    ...input,
    id: `n-${Date.now()}`,
    read: false,
    createdAt: new Date().toISOString(),
  }
  state.notifications.unshift(notification)
  persistState(state)
  return notification
}

export function markNotificationRead(notificationId: string) {
  const state = getMockStore()
  state.notifications = state.notifications.map(notification =>
    notification.id === notificationId ? { ...notification, read: true } : notification
  )
  persistState(state)
}
