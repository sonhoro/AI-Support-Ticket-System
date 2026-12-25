'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import type { SafeUser } from '@/lib/types/ticket'

const navItems = [
  { href: '/dashboard', label: 'Dashboard', icon: '▣', exact: true },
  { href: '/dashboard/tickets', label: 'Tickets', icon: '✓', exact: false },
  { href: '/dashboard/tickets/new', label: 'Nuevo ticket', icon: '+', exact: true },
  { href: '/dashboard/admin', label: 'Admin', icon: '⚑', exact: false, adminOnly: true },
]

export function Sidebar({ user, demoMode }: { user: SafeUser; demoMode?: boolean }) {
  const pathname = usePathname()
  const router = useRouter()

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' })
    router.push('/login')
    router.refresh()
  }

  const visibleItems = navItems.filter(item => !item.adminOnly || user.role === 'admin')

  return (
    <aside className="w-full shrink-0 rounded-3xl border border-white/10 bg-slate-950/80 p-5 text-slate-100 shadow-2xl shadow-slate-950/40 backdrop-blur-xl lg:w-[260px]">
      <div className="mb-8 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-400 to-violet-500 font-bold text-slate-950">
          AI
        </div>
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-slate-400">Support</p>
          <p className="text-base font-semibold">AI Ticketing</p>
        </div>
      </div>

      {demoMode && (
        <div className="mb-4 rounded-2xl border border-amber-400/25 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
          <span className="font-semibold">Modo Demo 24/7</span> — datos en memoria y análisis IA con fallback automático.
        </div>
      )}

      <div className="mb-6 rounded-2xl border border-cyan-500/20 bg-cyan-500/10 p-3">
        <p className="text-xs uppercase tracking-[0.2em] text-cyan-200">Sesión</p>
        <p className="mt-2 font-medium text-white">{user.fullName}</p>
        <p className="text-xs uppercase tracking-wider text-slate-300">{user.role}</p>
      </div>

      <nav className="space-y-2">
        {visibleItems.map(item => {
          const isActive = item.exact
            ? pathname === item.href
            : pathname === item.href ||
              (pathname.startsWith(`${item.href}/`) &&
                !(item.href === '/dashboard/tickets' && pathname === '/dashboard/tickets/new'))
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center justify-between rounded-2xl px-3 py-3 text-sm transition ${
                isActive
                  ? 'bg-white/10 text-white shadow-lg shadow-cyan-500/10'
                  : 'text-slate-300 hover:bg-white/5 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3">
                <span>{item.icon}</span>
                {item.label}
              </span>
              {item.href === '/dashboard' && <span className="text-xs text-emerald-300">Live</span>}
            </Link>
          )
        })}
      </nav>

      <button
        type="button"
        onClick={handleLogout}
        className="mt-8 flex w-full items-center justify-center gap-2 rounded-2xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm font-medium text-red-200 transition hover:bg-red-500/20"
      >
        Cerrar sesión
      </button>
    </aside>
  )
}
