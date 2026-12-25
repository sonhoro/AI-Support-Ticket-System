import { z } from 'zod'

export const TicketStatusSchema = z.enum(['open', 'in_progress', 'resolved', 'closed'])
export const TicketPrioritySchema = z.enum(['low', 'medium', 'high', 'critical'])
export const AIClassificationSchema = z.enum(['billing', 'technical', 'general', 'urgent'])
export const AIRiskLevelSchema = z.enum(['low', 'medium', 'high', 'critical'])

export const CreateTicketSchema = z.object({
  title: z.string().trim().min(5, 'El título debe tener al menos 5 caracteres').max(150),
  description: z.string().trim().min(20, 'La descripción debe tener al menos 20 caracteres').max(5000),
  category_id: z.string().trim().min(1, 'La categoría seleccionada no es válida').optional(),
  priority: TicketPrioritySchema.default('medium'),
})

export const UpdateTicketSchema = z
  .object({
    status: TicketStatusSchema.optional(),
    priority: TicketPrioritySchema.optional(),
    assignedTo: z.string().trim().min(1).nullable().optional(),
  })
  .refine(
    data => data.status !== undefined || data.priority !== undefined || data.assignedTo !== undefined,
    { message: 'Debes enviar al menos un campo válido para actualizar.' }
  )

export const CreateCommentSchema = z.object({
  message: z.string().trim().min(1, 'El comentario no puede estar vacío').max(2000),
})

export const TicketQuerySchema = z.object({
  status: TicketStatusSchema.optional(),
  priority: TicketPrioritySchema.optional(),
  search: z.string().trim().max(120).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(10),
})

export const LoginSchema = z.object({
  email: z.string().trim().email('Email no válido'),
  password: z.string().min(1, 'La contraseña es obligatoria'),
})

export const RegisterSchema = z.object({
  fullName: z.string().trim().min(2, 'El nombre debe tener al menos 2 caracteres').max(100),
  email: z.string().trim().email('Email no válido'),
  password: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres').max(128),
})

export const AIResponseSchema = z.object({
  summary: z.string().min(1),
  classification: AIClassificationSchema,
  suggestions: z.array(z.string().min(1)).min(1).max(5),
  riskLevel: AIRiskLevelSchema,
})

export const N8nInboundSchema = z.object({
  event: z.enum(['notification.send', 'ticket.update']),
  ticketId: z.string().trim().min(1),
  notification: z
    .object({
      userId: z.string().trim().min(1),
      type: z.enum(['info', 'warning', 'critical']).default('info'),
      title: z.string().trim().min(1).max(120),
      body: z.string().trim().min(1).max(1000),
    })
    .optional(),
  ticketUpdate: z
    .object({
      status: TicketStatusSchema.optional(),
      assigned_to: z.string().trim().min(1).optional(),
    })
    .optional(),
})

export type CreateTicketInput = z.infer<typeof CreateTicketSchema>
export type UpdateTicketInput = z.infer<typeof UpdateTicketSchema>
export type CreateCommentInput = z.infer<typeof CreateCommentSchema>
export type AIAnalysisResult = z.infer<typeof AIResponseSchema>
export type N8nInboundInput = z.infer<typeof N8nInboundSchema>
