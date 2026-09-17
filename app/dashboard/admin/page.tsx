import { getTickets, getUsers } from '@/lib/mock/store'

export default function AdminPage() {
  const users = getUsers()
  const tickets = getTickets()

  return (
    <main className="space-y-6">
      <div className="rounded-3xl border border-slate-700 bg-slate-900/50 p-6">
        <p className="text-xs uppercase tracking-[0.22em] text-amber-200">Admin</p>
        <h1 className="mt-2 text-3xl font-bold text-white">Panel de administración</h1>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <div className="rounded-3xl border border-slate-700 bg-slate-900/50 p-6">
          <h2 className="text-xl font-semibold text-white">Usuarios</h2>
          <div className="mt-4 space-y-3">
            {users.map(user => (
              <div key={user.id} className="flex items-center justify-between rounded-2xl border border-slate-700 bg-slate-950/40 p-3">
                <div>
                  <p className="font-medium text-white">{user.fullName}</p>
                  <p className="text-xs text-slate-400">{user.email}</p>
                </div>
                <span className="rounded-full border border-cyan-500/20 bg-cyan-500/10 px-2 py-1 text-xs uppercase tracking-[0.2em] text-cyan-200">{user.role}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-3xl border border-slate-700 bg-slate-900/50 p-6">
          <h2 className="text-xl font-semibold text-white">Asignación</h2>
          <div className="mt-4 space-y-3">
            {tickets.slice(0, 5).map(ticket => (
              <div key={ticket.id} className="rounded-2xl border border-slate-700 bg-slate-950/40 p-3">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-medium text-white">{ticket.title}</p>
                  <span className="text-xs uppercase text-slate-300">{ticket.priority}</span>
                </div>
                <p className="mt-2 text-xs text-slate-400">Asignado a: {ticket.assignedTo ?? 'Sin asignación'}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </main>
  )
}
