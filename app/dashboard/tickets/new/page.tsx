import { TicketForm } from '@/components/tickets/TicketForm'
import { getCategories } from '@/lib/mock/store'

export const metadata = {
  title: 'Nuevo ticket | AI Support',
}

export default function NewTicketPage() {
  const categories = getCategories()

  return (
    <main className="space-y-6">
      <div className="rounded-3xl border border-slate-700 bg-slate-900/50 p-6">
        <p className="text-xs uppercase tracking-[0.22em] text-cyan-200">Nuevo ticket</p>
        <h1 className="mt-2 text-3xl font-bold text-white">Crear solicitud de soporte</h1>
      </div>

      <div className="rounded-3xl border border-slate-700 bg-slate-900/50 p-6">
        <TicketForm categories={categories} />
      </div>
    </main>
  )
}