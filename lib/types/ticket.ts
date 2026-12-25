export type TicketStatus = 'open' | 'in_progress' | 'resolved' | 'closed'
export type TicketPriority = 'low' | 'medium' | 'high' | 'critical'
export type AIClassification = 'billing' | 'technical' | 'general' | 'urgent'
export type AIRiskLevel = 'low' | 'medium' | 'high' | 'critical'
export type UserRole = 'admin' | 'agent' | 'user'

export interface User {
  id: string
  fullName: string
  email: string
  password: string
  role: UserRole
  avatarUrl?: string | null
  createdAt: string
}

export type SafeUser = Omit<User, 'password'>

export interface Category {
  id: string
  name: string
  color: string
  description?: string
}

export interface AIAnalysis {
  id: string
  classification: AIClassification
  riskLevel: AIRiskLevel
  summary: string
  suggestions: string[]
  isFallback?: boolean
  provider?: 'anthropic' | 'heuristic'
  createdAt: string
}

export interface Comment {
  id: string
  ticketId: string
  userId: string
  authorName: string
  message: string
  createdAt: string
}

export interface Notification {
  id: string
  userId: string
  title: string
  message: string
  type: 'info' | 'warning' | 'critical'
  read: boolean
  createdAt: string
  priority: TicketPriority
}

export interface Ticket {
  id: string
  title: string
  description: string
  status: TicketStatus
  priority: TicketPriority
  categoryId?: string | null
  createdBy?: string
  assignedTo?: string | null
  createdAt: string
  updatedAt: string
  comments: Comment[]
  aiAnalysis: AIAnalysis | null
}

export interface TicketListItem {
  id: string
  title: string
  status: TicketStatus
  priority: TicketPriority
  created_at: string
  updated_at: string
  categories: { id: string; name: string; color: string } | null
  profiles: { id: string; full_name: string; avatar_url: string | null } | null
  ai_analyses: {
    risk_level: AIRiskLevel
    classification: AIClassification
    summary: string
    created_at: string
  }[]
}

export interface CreateTicketPayload {
  title: string
  description: string
  category_id?: string
  priority: TicketPriority
}

export interface CreateTicketResponse {
  ticket: {
    id: string
    title: string
    status: TicketStatus
    priority: TicketPriority
    created_at: string
  }
  analysis: {
    summary: string
    classification: AIClassification
    suggestions: string[]
    riskLevel: AIRiskLevel
    isFallback: boolean
  }
}