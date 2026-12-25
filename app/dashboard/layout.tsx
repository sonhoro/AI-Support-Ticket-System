import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { Sidebar } from '@/components/dashboard/Sidebar'
import { getCurrentUserFromCookies, sanitizeUser } from '@/lib/mock/auth'
import { isDemoMode } from '@/lib/config/env'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const cookieStore = await cookies()
  const user = await getCurrentUserFromCookies(cookieStore)

  if (!user) {
    redirect('/login')
  }

  return (
    <div className="min-h-screen bg-[#020817] text-slate-100">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 lg:flex-row">
        <Sidebar user={sanitizeUser(user)} demoMode={isDemoMode()} />
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  )
}