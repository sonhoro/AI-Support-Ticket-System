'use client'

import { useState } from 'react'

export function CommentForm({ ticketId }: { ticketId: string }) {
  const [message, setMessage] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setSuccess(false)

    if (!message.trim()) {
      setError('Escribe un comentario antes de enviarlo.')
      return
    }

    setLoading(true)
    const res = await fetch(`/api/tickets/${ticketId}/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message }),
    })

    const data = await res.json().catch(() => ({ error: 'No se pudo guardar el comentario.' }))
    setLoading(false)

    if (!res.ok) {
      setError(data.error ?? 'No se pudo guardar el comentario.')
      return
    }

    setMessage('')
    setSuccess(true)
    window.location.reload()
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-3xl border border-slate-700 bg-slate-900/50 p-5">
      <label className="mb-2 block text-sm font-medium text-slate-200">Agregar comentario</label>
      <textarea
        value={message}
        onChange={e => setMessage(e.target.value)}
        rows={4}
        placeholder="Añade información adicional o un avance del caso..."
        className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-slate-100 focus:border-cyan-400 focus:outline-none"
      />
      {error && <p className="mt-2 text-sm text-red-300">{error}</p>}
      {success && <p className="mt-2 text-sm text-emerald-300">Comentario enviado.</p>}
      <button
        type="submit"
        disabled={loading}
        className="mt-4 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:opacity-90 disabled:opacity-60"
      >
        {loading ? 'Enviando...' : 'Enviar comentario'}
      </button>
    </form>
  )
}
