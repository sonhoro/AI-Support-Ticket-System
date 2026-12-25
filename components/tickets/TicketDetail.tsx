import Link from 'next/link'
import type { Comment, Ticket } from '@/lib/types/ticket'

const STATUS_STYLES: Record<string, string> = {
  open: 'bg-sky-500/10 text-sky-200 border-sky-400/30',
  in_progress: 'bg-violet-500/10 text-violet-200 border-violet-400/30',
  resolved: 'bg-emerald-500/10 text-emerald-200 border-emerald-400/30',
  closed: 'bg-slate-500/10 text-slate-200 border-slate-400/30',
}

const PRIORITY_STYLES: Record<string, string> = {
  low: 'text-emerald-300',
  medium: 'text-amber-300',
  high: 'text-orange-300',
  critical: 'text-red-300 font-bold',
}

function formatDate(value?: string) {
  if (!value) return 'Sin fecha'
  return new Intl.DateTimeFormat('es', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))
}

interface TicketDetailProps {
  ticket: Ticket & {
    category?: { id: string; name: string; color: string } | null
    assignee?: { id: string; fullName: string; email: string } | null
  }
  onApplySuggestion?: (suggestionText: string) => void
}

export function TicketDetail({ ticket, onApplySuggestion }: TicketDetailProps) {
  const analysis = ticket.aiAnalysis

  function handleApplySuggestions() {
    if (!analysis || !onApplySuggestion) return
    const draft = [
      'Plan de acción sugerido por IA:',
      ...analysis.suggestions.map(item => `- ${item}`),
    ].join('\n')
    onApplySuggestion(draft)
  }

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-slate-700 bg-slate-900/50 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/dashboard/tickets" className="text-sm text-slate-400 hover:text-white">
            ← Volver a tickets
          </Link>
          <div className="flex items-center gap-2">
            <span className={`rounded-full border px-3 py-1 text-xs font-medium ${STATUS_STYLES[ticket.status]}`}>
              {ticket.status}
            </span>
            <span className={`text-xs uppercase font-medium ${PRIORITY_STYLES[ticket.priority]}`}>
              {ticket.priority}
            </span>
          </div>
        </div>

        <h1 className="mt-6 text-3xl font-bold text-white">{ticket.title}</h1>
        <p className="mt-3 whitespace-pre-line text-sm text-slate-300">{ticket.description}</p>

        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-700 bg-slate-950/50 p-4">
            <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Categoría</p>
            <p className="mt-2 font-medium text-white">{ticket.category?.name ?? 'Sin categoría'}</p>
          </div>
          <div className="rounded-2xl border border-slate-700 bg-slate-950/50 p-4">
            <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Asignado</p>
            <p className="mt-2 font-medium text-white">{ticket.assignee?.fullName ?? 'Sin asignar'}</p>
          </div>
          <div className="rounded-2xl border border-slate-700 bg-slate-950/50 p-4">
            <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Actualizado</p>
            <p className="mt-2 font-medium text-white">{formatDate(ticket.updatedAt)}</p>
          </div>
        </div>
      </div>

      {analysis && (
        <div className="rounded-3xl border border-violet-500/30 bg-gradient-to-br from-violet-500/10 to-cyan-500/10 p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs uppercase tracking-[0.22em] text-violet-200">Análisis IA</p>
                {analysis.isFallback && (
                  <span className="rounded-full border border-amber-400/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium text-amber-200">
                    Fallback heurístico
                  </span>
                )}
              </div>
              <h2 className="mt-2 text-xl font-semibold text-white">{analysis.summary}</h2>
            </div>
            <span className="rounded-full border border-red-400/30 bg-red-500/10 px-3 py-1 text-xs font-medium uppercase text-red-200">
              {analysis.riskLevel}
            </span>
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-slate-300">Clasificación</p>
              <p className="mt-2 text-sm capitalize text-white">{analysis.classification}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-slate-300">Fecha análisis</p>
              <p className="mt-2 text-sm text-white">{formatDate(analysis.createdAt)}</p>
            </div>
          </div>

          <div className="mt-5">
            <p className="text-xs uppercase tracking-[0.2em] text-slate-300">Sugerencias</p>
            <ul className="mt-3 space-y-2 text-sm text-slate-100">
              {analysis.suggestions.map(suggestion => (
                <li key={suggestion} className="flex gap-2">
                  <span className="text-cyan-300">•</span>
                  <span>{suggestion}</span>
                </li>
              ))}
            </ul>
          </div>

          {onApplySuggestion && (
            <button
              type="button"
              onClick={handleApplySuggestions}
              className="mt-6 rounded-xl border border-white/15 bg-white/10 px-4 py-2 text-sm font-medium text-white transition hover:bg-white/20"
            >
              Aplicar sugerencia IA al comentario
            </button>
          )}
        </div>
      )}

      <div className="rounded-3xl border border-slate-700 bg-slate-900/50 p-6">
        <h2 className="text-xl font-semibold text-white">Historial de comentarios</h2>
        <div className="mt-4 space-y-4">
          {ticket.comments.length > 0 ? (
            ticket.comments.map((comment: Comment) => (
              <div key={comment.id} className="rounded-2xl border border-slate-700 bg-slate-950/40 p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-medium text-white">{comment.authorName}</p>
                  <span className="text-xs text-slate-400">{formatDate(comment.createdAt)}</span>
                </div>
                <p className="mt-2 whitespace-pre-line text-sm text-slate-300">{comment.message}</p>
              </div>
            ))
          ) : (
            <p className="text-sm text-slate-400">Todavía no hay comentarios en este ticket.</p>
          )}
        </div>
      </div>
    </div>
  )
}
