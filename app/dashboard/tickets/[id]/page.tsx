'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { CommentForm } from '@/components/tickets/CommentForm'
import { TicketDetail } from '@/components/tickets/TicketDetail'
import type { Ticket } from '@/lib/types/ticket'

export default function TicketDetailPage() {
  const params = useParams<{ id: string }>()
  const id = params?.id

  const [ticket, setTicket] = useState<(Ticket & { category?: { id: string; name: string; color: string } | null; assignee?: { id: string; fullName: string; email: string } | null }) | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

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
        setTicket(data.ticket)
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
          <Link href="/dashboard/tickets" className="mt-4 inline-block rounded-lg bg-white/10 px-3 py-2 text-sm text-white hover:bg-white/15">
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
        <TicketDetail ticket={ticket} />

        <div className="space-y-6">
          <CommentForm ticketId={ticket.id} />
          <div className="rounded-3xl border border-slate-700 bg-slate-900/50 p-5">
            <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Acciones rápidas</p>
            <div className="mt-4 space-y-3">
              <button type="button" className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-200 hover:border-cyan-400/50">Marcar como en progreso</button>
              <button type="button" className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-200 hover:border-emerald-400/50">Resolver ticket</button>
              <button type="button" className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-200 hover:border-red-400/50">Escalar a soporte</button>
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}
