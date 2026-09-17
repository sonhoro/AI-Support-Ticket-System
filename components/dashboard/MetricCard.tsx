type MetricCardProps = {
  label: string
  value: string
  detail: string
  accent?: 'cyan' | 'violet' | 'emerald' | 'amber' | 'rose'
}

const accentStyles: Record<NonNullable<MetricCardProps['accent']>, string> = {
  cyan: 'from-cyan-500/20 to-cyan-500/5 border-cyan-500/20 text-cyan-100',
  violet: 'from-violet-500/20 to-violet-500/5 border-violet-500/20 text-violet-100',
  emerald: 'from-emerald-500/20 to-emerald-500/5 border-emerald-500/20 text-emerald-100',
  amber: 'from-amber-500/20 to-amber-500/5 border-amber-500/20 text-amber-100',
  rose: 'from-rose-500/20 to-rose-500/5 border-rose-500/20 text-rose-100',
}

export function MetricCard({ label, value, detail, accent = 'cyan' }: MetricCardProps) {
  return (
    <div className={`rounded-3xl border bg-gradient-to-br p-5 ${accentStyles[accent]}`}>
      <p className="text-xs uppercase tracking-[0.2em] text-slate-300">{label}</p>
      <p className="mt-4 text-3xl font-bold text-white">{value}</p>
      <p className="mt-2 text-xs text-slate-300">{detail}</p>
    </div>
  )
}
