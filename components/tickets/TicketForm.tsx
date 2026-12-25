'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import type { CreateTicketPayload, CreateTicketResponse, TicketPriority } from '@/lib/types/ticket'

interface Category {
  id: string
  name: string
  color: string
}

interface TicketFormProps {
  categories: Category[]
}

const PRIORITY_OPTIONS: { value: TicketPriority; label: string; color: string }[] = [
  { value: 'low', label: 'Baja', color: 'border-slate-500/40 bg-slate-500/10 text-slate-200' },
  { value: 'medium', label: 'Media', color: 'border-amber-400/40 bg-amber-500/15 text-amber-200' },
  { value: 'high', label: 'Alta', color: 'border-orange-400/40 bg-orange-500/15 text-orange-200' },
  { value: 'critical', label: 'Crítica', color: 'border-red-400/40 bg-red-500/15 text-red-200' },
]

const RISK_COLORS: Record<string, string> = {
  low: 'border-emerald-400/30 bg-emerald-500/10 text-emerald-100',
  medium: 'border-amber-400/30 bg-amber-500/10 text-amber-100',
  high: 'border-orange-400/30 bg-orange-500/10 text-orange-100',
  critical: 'border-red-400/30 bg-red-500/10 text-red-100',
}

const RISK_ICONS: Record<string, string> = {
  low: '●',
  medium: '◆',
  high: '▲',
  critical: '⬟',
}

export function TicketForm({ categories }: TicketFormProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  const [form, setForm] = useState<CreateTicketPayload>({
    title: '',
    description: '',
    category_id: undefined,
    priority: 'medium',
  })

  const [errors, setErrors] = useState<Partial<Record<keyof CreateTicketPayload, string>>>({})
  const [serverError, setServerError] = useState<string | null>(null)
  const [analysis, setAnalysis] = useState<CreateTicketResponse['analysis'] | null>(null)

  function validate(): boolean {
    const next: typeof errors = {}
    if (form.title.trim().length < 5) {
      next.title = 'El título debe tener al menos 5 caracteres.'
    }
    if (form.description.trim().length < 20) {
      next.description = 'La descripción debe tener al menos 20 caracteres.'
    }
    setErrors(next)
    return Object.keys(next).length === 0
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!validate()) return

    setServerError(null)
    setAnalysis(null)

    startTransition(async () => {
      try {
        const res = await fetch('/api/tickets', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(form),
        })

        const data = await res.json()

        if (!res.ok) {
          setServerError(data.error ?? 'Error al crear el ticket.')
          return
        }

        const response = data as CreateTicketResponse
        setAnalysis(response.analysis)

        setTimeout(() => {
          router.push(`/dashboard/tickets/${response.ticket.id}`)
          router.refresh()
        }, 1800)
      } catch {
        setServerError('Error de conexión. Verifica tu red e intenta nuevamente.')
      }
    })
  }

  return (
    <div className="mx-auto max-w-2xl">
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-slate-200">
            Título <span className="text-red-400">*</span>
          </label>
          <input
            type="text"
            value={form.title}
            onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
            placeholder="Ej: No puedo acceder a mi factura del mes de mayo"
            maxLength={150}
            className={`w-full rounded-xl border bg-slate-950 px-4 py-2.5 text-sm text-slate-100 placeholder-slate-500 outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/20 ${
              errors.title ? 'border-red-400/60' : 'border-slate-700'
            }`}
          />
          {errors.title && <p className="text-xs text-red-300">{errors.title}</p>}
          <p className="text-right text-xs text-slate-500">{form.title.length}/150</p>
        </div>

        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-slate-200">
            Descripción <span className="text-red-400">*</span>
          </label>
          <textarea
            value={form.description}
            onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
            placeholder="Describe el problema con el mayor detalle posible: pasos para reproducirlo, mensajes de error, cuándo comenzó..."
            rows={6}
            maxLength={5000}
            className={`w-full resize-none rounded-xl border bg-slate-950 px-4 py-2.5 text-sm text-slate-100 placeholder-slate-500 outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/20 ${
              errors.description ? 'border-red-400/60' : 'border-slate-700'
            }`}
          />
          {errors.description && <p className="text-xs text-red-300">{errors.description}</p>}
          <p className="text-right text-xs text-slate-500">{form.description.length}/5000</p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-200">Categoría</label>
            <select
              value={form.category_id ?? ''}
              onChange={e => setForm(f => ({ ...f, category_id: e.target.value || undefined }))}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-slate-100 outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/20"
            >
              <option value="">Sin categoría</option>
              {categories.map(cat => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-200">Prioridad</label>
            <div className="grid grid-cols-2 gap-1.5">
              {PRIORITY_OPTIONS.map(opt => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setForm(f => ({ ...f, priority: opt.value }))}
                  className={`rounded-lg border px-2 py-1.5 text-xs font-medium transition ${
                    form.priority === opt.value
                      ? `${opt.color} ring-1 ring-cyan-400`
                      : 'border-slate-700 bg-slate-950 text-slate-400 hover:border-slate-500'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {serverError && (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
            {serverError}
          </div>
        )}

        {analysis && (
          <div className={`space-y-3 rounded-2xl border px-4 py-4 ${RISK_COLORS[analysis.riskLevel]}`}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide opacity-80">
                Análisis IA
              </span>
              <span className="flex items-center gap-1 text-xs font-bold uppercase">
                {RISK_ICONS[analysis.riskLevel]} Riesgo {analysis.riskLevel}
              </span>
            </div>
            <p className="text-sm leading-relaxed">{analysis.summary}</p>
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wide opacity-80">Sugerencias</p>
              <ul className="space-y-1">
                {analysis.suggestions.map((s, i) => (
                  <li key={i} className="flex gap-2 text-sm">
                    <span className="opacity-60">→</span>
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
            </div>
            {analysis.isFallback && (
              <p className="text-xs italic opacity-75">
                * Análisis heurístico de respaldo (configura ANTHROPIC_API_KEY para usar Claude).
              </p>
            )}
            <p className="text-xs opacity-70">Redirigiendo al detalle del ticket...</p>
          </div>
        )}

        <button
          type="submit"
          disabled={isPending || !!analysis}
          className="w-full rounded-xl bg-gradient-to-r from-cyan-500 to-violet-500 px-6 py-3 text-sm font-semibold text-slate-950 transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending ? (
            <span className="flex items-center justify-center gap-2">
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-950 border-t-transparent" />
              Analizando con IA...
            </span>
          ) : analysis ? (
            '✓ Ticket creado'
          ) : (
            'Crear ticket'
          )}
        </button>
      </form>
    </div>
  )
}