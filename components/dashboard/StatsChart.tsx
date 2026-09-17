type StatsChartProps = {
  data: Array<{ label: string; value: number; color: string }>
}

export function StatsChart({ data }: StatsChartProps) {
  const max = Math.max(...data.map(item => item.value), 1)

  return (
    <div className="space-y-4">
      {data.map(item => (
        <div key={item.label} className="space-y-2">
          <div className="flex items-center justify-between text-sm text-slate-300">
            <span>{item.label}</span>
            <span>{item.value}</span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full"
              style={{ width: `${(item.value / max) * 100}%`, background: item.color }}
            />
          </div>
        </div>
      ))}
    </div>
  )
}
