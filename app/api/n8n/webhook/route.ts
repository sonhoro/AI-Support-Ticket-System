import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'
import { isSupabaseAdminConfigured } from '@/lib/config/env'
import { timingSafeEqualStrings } from '@/lib/security/hmac'
import { N8nInboundSchema } from '@/lib/validations/ticket'
import { addNotification, updateTicket } from '@/lib/mock/store'

export async function POST(request: NextRequest) {
  try {
    const secret = process.env.N8N_WEBHOOK_SECRET
    if (!secret) {
      console.error('[n8n/webhook] N8N_WEBHOOK_SECRET no configurado')
      return NextResponse.json({ error: 'Webhook no configurado.' }, { status: 500 })
    }

    const rawBody = await request.json().catch(() => null)
    const headerSecret = request.headers.get('x-n8n-secret') ?? ''
    const bodySecret = typeof rawBody?.secret === 'string' ? rawBody.secret : ''
    const providedSecret = headerSecret || bodySecret

    if (!providedSecret || !timingSafeEqualStrings(providedSecret, secret)) {
      console.warn('[n8n/webhook] Secret inválido — llamada no autorizada')
      return NextResponse.json({ error: 'No autorizado.' }, { status: 401 })
    }

    const parsed = N8nInboundSchema.safeParse(rawBody)
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Payload inválido.', details: parsed.error.flatten().fieldErrors },
        { status: 422 }
      )
    }

    const { event, ticketId, notification, ticketUpdate } = parsed.data
    const useSupabase = isSupabaseAdminConfigured()

    switch (event) {
      case 'notification.send': {
        if (!notification) {
          return NextResponse.json(
            { error: 'notification requerido para este evento.' },
            { status: 422 }
          )
        }

        if (useSupabase) {
          const supabase = createAdminClient()
          const { error } = await supabase.from('notifications').insert({
            user_id: notification.userId,
            ticket_id: ticketId,
            type: notification.type,
            title: notification.title,
            body: notification.body,
            metadata: { source: 'n8n', event },
          })

          if (error) {
            console.error('[n8n/webhook] Error insertando notificación:', error)
            return NextResponse.json({ error: 'Error guardando notificación.' }, { status: 500 })
          }
        } else {
          addNotification({
            userId: notification.userId,
            title: notification.title,
            message: notification.body,
            type: notification.type,
            priority: notification.type === 'critical' ? 'critical' : 'medium',
          })
        }

        return NextResponse.json({ ok: true, event, ticketId }, { status: 200 })
      }

      case 'ticket.update': {
        if (!ticketUpdate || (!ticketUpdate.status && !ticketUpdate.assigned_to)) {
          return NextResponse.json(
            { error: 'No hay campos válidos para actualizar.' },
            { status: 422 }
          )
        }

        if (useSupabase) {
          const supabase = createAdminClient()
          const allowedFields: Record<string, unknown> = {}
          if (ticketUpdate.status) allowedFields.status = ticketUpdate.status
          if (ticketUpdate.assigned_to) allowedFields.assigned_to = ticketUpdate.assigned_to

          const { error } = await supabase
            .from('tickets')
            .update(allowedFields)
            .eq('id', ticketId)

          if (error) {
            console.error('[n8n/webhook] Error actualizando ticket:', error)
            return NextResponse.json({ error: 'Error actualizando ticket.' }, { status: 500 })
          }
        } else {
          const updated = updateTicket(ticketId, {
            ...(ticketUpdate.status ? { status: ticketUpdate.status } : {}),
            ...(ticketUpdate.assigned_to ? { assignedTo: ticketUpdate.assigned_to } : {}),
          })
          if (!updated) {
            return NextResponse.json({ error: 'Ticket no encontrado.' }, { status: 404 })
          }
        }

        return NextResponse.json({ ok: true, event, ticketId }, { status: 200 })
      }
    }
  } catch (error) {
    console.error('[n8n/webhook] Error inesperado:', error)
    return NextResponse.json({ error: 'Error interno del servidor.' }, { status: 500 })
  }
}

export async function GET() {
  return NextResponse.json({ error: 'Método no permitido.' }, { status: 405 })
}