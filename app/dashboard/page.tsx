import { MetricCard } from '@/components/dashboard/MetricCard'
import { StatsChart } from '@/components/dashboard/StatsChart'
import { getMetrics, getTickets } from '@/lib/mock/store'

export default function DashboardPage() {
  const metrics = getMetrics()
  const recentTickets = getTickets().slice(0, 5)

  const statusData = [
    { label: 'Abiertos', value: metrics.byStatus.open, color: '#38bdf8' },
    { label: 'En progreso', value: metrics.byStatus.in_progress, color: '#8b5cf6' },
    { label: 'Resueltos', value: metrics.byStatus.resolved, color: '#34d399' },
    { label: 'Cerrados', value: metrics.byStatus.closed, color: '#94a3b8' },
  ]

  return (
    <main className="space-y-6">
      <div className="rounded-3xl border border-slate-700 bg-slate-900/50 p-6">
        <p className="text-xs uppercase tracking-[0.22em] text-cyan-200">Resumen</p>
        <h1 className="mt-3 text-3xl font-bold text-white">Dashboard operativo</h1>
        <p className="mt-2 text-sm text-slate-300">Monitorea el volumen de atención, prioridad, y resolución en tiempo real.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Tickets totales" value={String(metrics.total)} detail="Total del sistema" accent="cyan" />
        <MetricCard label="Activos" value={String(metrics.active)} detail="Sin cerrar ni resolver" accent="violet" />
        <MetricCard label="Prioridad crítica" value={String(metrics.urgent)} detail="Tickets con riesgo alto" accent="rose" />
        <MetricCard label="Tiempo medio" value={`${metrics.avgResolutionHours}h`} detail="Resolución promedio" accent="emerald" />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-3xl border border-slate-700 bg-slate-900/50 p-6">
          <h2 className="text-xl font-semibold text-white">Distribución por estado</h2>
          <div className="mt-6">
            <StatsChart data={statusData} />
          </div>
        </div>

        <div className="rounded-3xl border border-slate-700 bg-slate-900/50 p-6">
          <h2 className="text-xl font-semibold text-white">Prioridad</h2>
          <div className="mt-6 space-y-4 text-sm text-slate-300">
            <div className="flex items-center justify-between"><span>Baja</span><span>{metrics.byPriority.low}</span></div>
            <div className="flex items-center justify-between"><span>Media</span><span>{metrics.byPriority.medium}</span></div>
            <div className="flex items-center justify-between"><span>Alta</span><span>{metrics.byPriority.high}</span></div>
            <div className="flex items-center justify-between"><span>Crítica</span><span>{metrics.byPriority.critical}</span></div>
          </div>
        </div>
      </div>

      <div className="rounded-3xl border border-slate-700 bg-slate-900/50 p-6">
        <h2 className="text-xl font-semibold text-white">Tickets recientes</h2>
        <div className="mt-5 space-y-3">
          {recentTickets.map(ticket => (
            <a key={ticket.id} href={`/dashboard/tickets/${ticket.id}`} className="block rounded-2xl border border-slate-700 bg-slate-950/40 p-4 transition hover:border-cyan-400/50">
              <div className="flex items-center justify-between gap-3">
                <p className="font-medium text-white">{ticket.title}</p>
                <span className="rounded-full border border-sky-500/20 bg-sky-500/10 px-2 py-1 text-[10px] uppercase tracking-[0.2em] text-sky-200">{ticket.status}</span>
              </div>
              <p className="mt-2 text-xs text-slate-400">{new Date(ticket.updatedAt).toLocaleString('es-ES')}</p>
            </a>
          ))}
        </div>
      </div>
    </main>
  )
}
