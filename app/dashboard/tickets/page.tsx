import Link from 'next/link'
import { TicketList } from '@/components/tickets/TicketList'

export const metadata = {
  title: 'Tickets | AI Support',
}

export default function TicketsPage() {
  return (
    <main className="space-y-6">
      <div className="rounded-3xl border border-slate-700 bg-slate-900/50 p-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-[0.22em] text-cyan-200">Tickets</p>
            <h1 className="mt-2 text-3xl font-bold text-white">Gestión de soporte</h1>
          </div>
          <Link href="/dashboard/tickets/new" className="rounded-xl bg-gradient-to-r from-cyan-500 to-violet-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:opacity-90">
            + Nuevo ticket
          </Link>
        </div>
      </div>

      <div className="rounded-3xl border border-slate-700 bg-slate-900/50 p-6">
        <TicketList />
      </div>
    </main>
  )
}