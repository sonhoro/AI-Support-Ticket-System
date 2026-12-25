'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import type { TicketListItem, TicketStatus, TicketPriority, AIRiskLevel } from '@/lib/types/ticket'

const STATUS_STYLES: Record<TicketStatus, string> = {
  open: 'bg-sky-500/10 text-sky-200 border-sky-400/30',
  in_progress: 'bg-violet-500/10 text-violet-200 border-violet-400/30',
  resolved: 'bg-emerald-500/10 text-emerald-200 border-emerald-400/30',
  closed: 'bg-slate-500/10 text-slate-300 border-slate-400/30',
}

const STATUS_LABELS: Record<TicketStatus, string> = {
  open: 'Abierto',
  in_progress: 'En progreso',
  resolved: 'Resuelto',
  closed: 'Cerrado',
}

const PRIORITY_STYLES: Record<TicketPriority, string> = {
  low: 'text-slate-400',
  medium: 'text-amber-300',
  high: 'text-orange-300',
  critical: 'text-red-300 font-bold',
}

const PRIORITY_LABELS: Record<TicketPriority, string> = {
  low: 'Baja',
  medium: 'Media',
  high: 'Alta',
  critical: 'Crítica',
}

const RISK_DOT: Record<AIRiskLevel, string> = {
  low: 'bg-emerald-400',
  medium: 'bg-amber-400',
  high: 'bg-orange-500',
  critical: 'bg-red-500 animate-pulse',
}

function formatDate(iso: string) {
  return new Intl.DateTimeFormat('es', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso))
}

export function TicketList() {
  const [tickets, setTickets] = useState<TicketListItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 1 })

  const [filters, setFilters] = useState<{
    status: string
    priority: string
    search: string
    page: number
  }>({ status: '', priority: '', search: '', page: 1 })

  const fetchTickets = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const params = new URLSearchParams()
      if (filters.status) params.set('status', filters.status)
      if (filters.priority) params.set('priority', filters.priority)
      if (filters.search.trim()) params.set('search', filters.search.trim())
      params.set('page', String(filters.page))

      const res = await fetch(`/api/tickets?${params.toString()}`)
      const data = await res.json()

      if (!res.ok) {
        setError(data.error ?? 'Error al cargar los tickets.')
        return
      }

      setTickets(data.tickets ?? [])
      setPagination({
        page: data.pagination.page,
        total: data.pagination.total,
        totalPages: data.pagination.totalPages,
      })
    } catch {
      setError('Error de conexión.')
    } finally {
      setLoading(false)
    }
  }, [filters])

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchTickets()
    }, filters.search ? 250 : 0)
    return () => clearTimeout(timer)
  }, [fetchTickets, filters.search])

  function setFilter(key: keyof typeof filters, value: string | number) {
    setFilters(f => ({ ...f, [key]: value, page: key !== 'page' ? 1 : (value as number) }))
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <input
          type="search"
          value={filters.search}
          onChange={e => setFilter('search', e.target.value)}
          placeholder="Buscar por título o descripción..."
          className="min-w-[220px] flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder-slate-500 outline-none focus:border-cyan-400"
        />

        <select
          value={filters.status}
          onChange={e => setFilter('status', e.target.value)}
          className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-200 outline-none focus:border-cyan-400"
        >
          <option value="">Todos los estados</option>
          <option value="open">Abierto</option>
          <option value="in_progress">En progreso</option>
          <option value="resolved">Resuelto</option>
          <option value="closed">Cerrado</option>
        </select>

        <select
          value={filters.priority}
          onChange={e => setFilter('priority', e.target.value)}
          className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-200 outline-none focus:border-cyan-400"
        >
          <option value="">Todas las prioridades</option>
          <option value="low">Baja</option>
          <option value="medium">Media</option>
          <option value="high">Alta</option>
          <option value="critical">Crítica</option>
        </select>

        <span className="ml-auto text-sm text-slate-400">
          {pagination.total} ticket{pagination.total !== 1 ? 's' : ''}
        </span>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          {error}
        </div>
      )}

      {loading && (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-20 animate-pulse rounded-2xl bg-slate-800/60" />
          ))}
        </div>
      )}

      {!loading && !error && tickets.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-700 py-16 text-center">
          <p className="text-sm text-slate-400">No hay tickets con los filtros seleccionados.</p>
          <Link
            href="/dashboard/tickets/new"
            className="mt-3 inline-block text-sm font-medium text-cyan-300 hover:underline"
          >
            Crear el primero →
          </Link>
        </div>
      )}

      {!loading && tickets.length > 0 && (
        <div className="space-y-2">
          {tickets.map(ticket => {
            const latestAnalysis = ticket.ai_analyses?.[0] ?? null
            return (
              <Link
                key={ticket.id}
                href={`/dashboard/tickets/${ticket.id}`}
                className="group flex items-start gap-4 rounded-2xl border border-slate-700/80 bg-slate-950/60 px-5 py-4 transition hover:border-cyan-400/50 hover:bg-slate-900/70"
              >
                <div className="mt-1.5 flex-shrink-0">
                  {latestAnalysis ? (
                    <span
                      className={`block h-2.5 w-2.5 rounded-full ${RISK_DOT[latestAnalysis.risk_level]}`}
                      title={`Riesgo IA: ${latestAnalysis.risk_level}`}
                    />
                  ) : (
                    <span className="block h-2.5 w-2.5 rounded-full bg-slate-600" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="truncate text-sm font-medium text-white group-hover:text-cyan-200">
                      {ticket.title}
                    </p>
                    <span
                      className={`flex-shrink-0 rounded-md border px-2 py-0.5 text-xs font-medium ${STATUS_STYLES[ticket.status]}`}
                    >
                      {STATUS_LABELS[ticket.status]}
                    </span>
                  </div>

                  <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
                    {ticket.categories && (
                      <span className="flex items-center gap-1">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: ticket.categories.color }}
                        />
                        {ticket.categories.name}
                      </span>
                    )}
                    <span className={PRIORITY_STYLES[ticket.priority]}>
                      {PRIORITY_LABELS[ticket.priority]}
                    </span>
                    {ticket.profiles && <span>Asignado a {ticket.profiles.full_name}</span>}
                    {latestAnalysis && (
                      <span className="italic text-slate-400">
                        IA: {latestAnalysis.classification}
                      </span>
                    )}
                    <span className="ml-auto">{formatDate(ticket.created_at)}</span>
                  </div>

                  {latestAnalysis?.summary && (
                    <p className="mt-1.5 truncate text-xs italic text-slate-500">
                      {latestAnalysis.summary}
                    </p>
                  )}
                </div>
              </Link>
            )
          })}
        </div>
      )}

      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-2">
          <button
            disabled={pagination.page <= 1}
            onClick={() => setFilter('page', pagination.page - 1)}
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-200 hover:border-cyan-400/50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            ← Anterior
          </button>
          <span className="text-sm text-slate-400">
            {pagination.page} / {pagination.totalPages}
          </span>
          <button
            disabled={pagination.page >= pagination.totalPages}
            onClick={() => setFilter('page', pagination.page + 1)}
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-200 hover:border-cyan-400/50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Siguiente →
          </button>
        </div>
      )}
    </div>
  )
}