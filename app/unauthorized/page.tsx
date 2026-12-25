import Link from 'next/link'

export const metadata = {
  title: 'Acceso denegado | AI Support',
}

export default function UnauthorizedPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#020817] px-4">
      <div className="w-full max-w-sm text-center">
        <div className="rounded-3xl border border-white/10 bg-slate-900/60 px-8 py-10 shadow-2xl backdrop-blur-xl">
          <p className="text-4xl">🔒</p>
          <h1 className="mt-4 text-xl font-bold text-white">Acceso denegado</h1>
          <p className="mt-2 text-sm text-slate-400">
            No tienes permisos para acceder a esta sección.
            Contacta a un administrador si crees que esto es un error.
          </p>
          <Link
            href="/dashboard/tickets"
            className="mt-6 inline-block rounded-xl bg-gradient-to-r from-cyan-500 to-violet-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:opacity-90"
          >
            Volver a mis tickets
          </Link>
        </div>
      </div>
    </main>
  )
}