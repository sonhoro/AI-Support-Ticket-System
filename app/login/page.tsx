'use client'

import { useState, useTransition, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { getSafeRedirectPath } from '@/lib/security/redirect'

const DEMO_ACCOUNTS = [
  { label: 'Admin', email: 'admin@demo.com', pass: 'admin123' },
  { label: 'Agent', email: 'agent@demo.com', pass: 'agent123' },
  { label: 'User', email: 'user@demo.com', pass: 'user123' },
]

function LoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const redirectTo = getSafeRedirectPath(searchParams.get('redirectTo'), '/dashboard')

  const [isPending, startTransition] = useTransition()
  const [email, setEmail] = useState('admin@demo.com')
  const [password, setPassword] = useState('admin123')
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    startTransition(async () => {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })

      const data = await res.json().catch(() => ({ error: 'Error de conexión.' }))

      if (!res.ok) {
        setError(data.error ?? 'Credenciales inválidas.')
        return
      }

      router.push(redirectTo)
      router.refresh()
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="space-y-1.5">
        <label className="block text-sm font-medium text-slate-200">Email</label>
        <input
          type="email"
          value={email}
          onChange={e => setEmail(e.target.value)}
          placeholder="tu@email.com"
          required
          autoComplete="email"
          className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-slate-100 placeholder-slate-500 outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/20"
        />
      </div>
      <div className="space-y-1.5">
        <label className="block text-sm font-medium text-slate-200">Contraseña</label>
        <input
          type="password"
          value={password}
          onChange={e => setPassword(e.target.value)}
          placeholder="••••••••"
          required
          autoComplete="current-password"
          className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-slate-100 placeholder-slate-500 outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/20"
        />
      </div>
      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          {error}
        </div>
      )}
      <div className="rounded-xl border border-cyan-500/20 bg-cyan-500/10 p-3">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-cyan-200">
          Cuentas demo (click para autocompletar)
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {DEMO_ACCOUNTS.map(account => (
            <button
              key={account.email}
              type="button"
              onClick={() => {
                setEmail(account.email)
                setPassword(account.pass)
              }}
              className="rounded-lg border border-cyan-400/25 bg-slate-950/60 px-2.5 py-1 text-xs text-slate-200 transition hover:border-cyan-300 hover:text-white"
            >
              {account.label}
            </button>
          ))}
        </div>
      </div>
      <button
        type="submit"
        disabled={isPending}
        className="w-full rounded-xl bg-gradient-to-r from-cyan-500 to-violet-500 px-6 py-3 text-sm font-semibold text-slate-950 transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isPending ? (
          <span className="flex items-center justify-center gap-2">
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-950 border-t-transparent" />
            Iniciando sesión...
          </span>
        ) : (
          'Iniciar sesión'
        )}
      </button>
    </form>
  )
}

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#020817] px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-400 to-violet-500 font-bold text-slate-950">
            AI
          </div>
          <h1 className="text-2xl font-bold text-white">AI Support</h1>
          <p className="mt-1 text-sm text-slate-400">Inicia sesión para gestionar tus tickets</p>
        </div>
        <div className="rounded-3xl border border-white/10 bg-slate-900/60 px-7 py-8 shadow-2xl shadow-slate-950/40 backdrop-blur-xl">
          <Suspense
            fallback={
              <div className="space-y-5">
                <div className="h-10 animate-pulse rounded-xl bg-slate-800" />
                <div className="h-10 animate-pulse rounded-xl bg-slate-800" />
                <div className="h-11 animate-pulse rounded-xl bg-slate-700" />
              </div>
            }
          >
            <LoginForm />
          </Suspense>
          <p className="mt-6 text-center text-sm text-slate-400">
            ¿No tienes cuenta?{' '}
            <Link href="/register" className="font-medium text-cyan-300 hover:underline">
              Regístrate
            </Link>
          </p>
        </div>
      </div>
    </main>
  )
}