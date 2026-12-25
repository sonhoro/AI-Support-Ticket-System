'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { CommentForm } from '@/components/tickets/CommentForm'
import { TicketDetail } from '@/components/tickets/TicketDetail'
import type { Comment, Ticket, TicketPriority, TicketStatus } from '@/lib/types/ticket'

type TicketWithRelations = Ticket & {
  category?: { id: string; name: string; color: string } | null
  assignee?: { id: string; fullName: string; email: string } | null
}

export default function TicketDetailPage() {
  const params = useParams<{ id: string }>()
  const router = useRouter()
  const id = params?.id

  const [ticket, setTicket] = useState<TicketWithRelations | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [actionMessage, setActionMessage] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [busyAction, setBusyAction] = useState<string | null>(null)
  const [draftComment, setDraftComment] = useState<string | undefined>(undefined)

  useEffect(() => {
    if (!id) return

    let active = true
    setLoading(true)
    setError(null)

    fetch(`/api/tickets/${id}`)
      .then(async res => {
        const data = await res.json().catch(() => ({ error: 'Error al cargar el ticket.' }))
        if (!res.ok) {
          throw new Error(data.error ?? 'Ticket no encontrado.')
        }

        if (!active) return
        setTicket(data.ticket as TicketWithRelations)
      })
      .catch(err => {
        if (!active) return
        setError(err instanceof Error ? err.message : 'Ticket no encontrado.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [id])

  const handlePatch = useCallback(
    async (
      actionKey: string,
      patch: { status?: TicketStatus; priority?: TicketPriority },
      successText: string
    ) => {
      if (!ticket) return
      setBusyAction(actionKey)
      setActionError(null)
      setActionMessage(null)

      try {
        const res = await fetch(`/api/tickets/${ticket.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(patch),
        })
        const data = await res.json().catch(() => ({ error: 'No se pudo actualizar el ticket.' }))
        if (!res.ok) {
          setActionError(data.error ?? 'No se pudo actualizar el ticket.')
          return
        }

        setTicket(data.ticket as TicketWithRelations)
        setActionMessage(successText)
      } catch {
        setActionError('Error de conexión al actualizar el ticket.')
      } finally {
        setBusyAction(null)
      }
    },
    [ticket]
  )

  const handleDelete = useCallback(async () => {
    if (!ticket) return
    setBusyAction('delete')
    setActionError(null)
    setActionMessage(null)

    try {
      const res = await fetch(`/api/tickets/${ticket.id}`, { method: 'DELETE' })
      const data = await res.json().catch(() => ({ error: 'No se pudo eliminar el ticket.' }))
      if (!res.ok) {
        setActionError(data.error ?? 'No se pudo eliminar el ticket.')
        return
      }
      router.push('/dashboard/tickets')
      router.refresh()
    } catch {
      setActionError('Error de conexión al eliminar el ticket.')
    } finally {
      setBusyAction(null)
    }
  }, [ticket, router])

  const handleCommentAdded = useCallback((comment: Comment) => {
    setTicket(prev =>
      prev
        ? {
            ...prev,
            comments: [...prev.comments, comment],
            updatedAt: comment.createdAt,
          }
        : prev
    )
  }, [])

  const handleDraftConsumed = useCallback(() => {
    setDraftComment(undefined)
  }, [])

  if (loading) {
    return (
      <main className="space-y-6">
        <div className="rounded-3xl border border-slate-700 bg-slate-900/50 p-6">
          <div className="h-6 w-32 animate-pulse rounded bg-slate-700" />
          <div className="mt-4 h-10 w-3/4 animate-pulse rounded bg-slate-800" />
        </div>
      </main>
    )
  }

  if (error || !ticket) {
    return (
      <main className="space-y-6">
        <div className="rounded-3xl border border-red-500/30 bg-red-500/5 p-6 text-slate-100">
          <p className="text-sm font-medium text-red-200">{error ?? 'No se pudo cargar el ticket.'}</p>
          <Link
            href="/dashboard/tickets"
            className="mt-4 inline-block rounded-lg bg-white/10 px-3 py-2 text-sm text-white hover:bg-white/15"
          >
            ← Volver a tickets
          </Link>
        </div>
      </main>
    )
  }

  return (
    <main className="space-y-6">
      <div className="rounded-3xl border border-slate-700 bg-slate-900/50 p-6">
        <p className="text-xs uppercase tracking-[0.22em] text-violet-200">Detalle del ticket</p>
        <h1 className="mt-2 text-3xl font-bold text-white">Ticket #{ticket.id}</h1>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.3fr_0.7fr]">
        <TicketDetail
          ticket={ticket}
          onApplySuggestion={draft => {
            setDraftComment(draft)
            setActionMessage('Sugerencia IA cargada en el formulario de comentario.')
          }}
        />

        <div className="space-y-6">
          <CommentForm
            ticketId={ticket.id}
            draftMessage={draftComment}
            onDraftConsumed={handleDraftConsumed}
            onCommentAdded={handleCommentAdded}
          />
          <div className="rounded-3xl border border-slate-700 bg-slate-900/50 p-5">
            <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Acciones rápidas</p>
            <div className="mt-4 space-y-3">
              <button
                type="button"
                disabled={busyAction !== null || ticket.status === 'in_progress'}
                onClick={() =>
                  handlePatch('in_progress', { status: 'in_progress' }, 'Ticket marcado en progreso.')
                }
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-slate-200 transition hover:border-cyan-400/50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {busyAction === 'in_progress' ? 'Actualizando...' : 'Marcar como en progreso'}
              </button>
              <button
                type="button"
                disabled={busyAction !== null || ticket.status === 'resolved'}
                onClick={() =>
                  handlePatch('resolved', { status: 'resolved' }, 'Ticket marcado como resuelto.')
                }
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-slate-200 transition hover:border-emerald-400/50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {busyAction === 'resolved' ? 'Actualizando...' : 'Resolver ticket'}
              </button>
              <button
                type="button"
                disabled={busyAction !== null || ticket.priority === 'critical'}
                onClick={() =>
                  handlePatch(
                    'escalate',
                    { priority: 'critical', status: 'in_progress' },
                    'Ticket escalado a prioridad crítica.'
                  )
                }
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-slate-200 transition hover:border-amber-400/50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {busyAction === 'escalate' ? 'Escalando...' : 'Escalar a soporte crítico'}
              </button>
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={handleDelete}
                className="w-full rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2.5 text-sm text-red-200 transition hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {busyAction === 'delete' ? 'Eliminando...' : 'Eliminar ticket'}
              </button>
            </div>
            {actionMessage && (
              <p className="mt-3 text-xs text-emerald-300">{actionMessage}</p>
            )}
            {actionError && (
              <p className="mt-3 text-xs text-red-300">{actionError}</p>
            )}
          </div>
        </div>
      </div>
    </main>
  )
}
