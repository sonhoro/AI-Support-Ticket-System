
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { Sidebar } from '@/components/dashboard/Sidebar'
import { getCurrentUserFromCookies } from '@/lib/mock/auth'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const cookieStore = await cookies()
  const user = getCurrentUserFromCookies(cookieStore)

  if (!user) {
    redirect('/login')
  }

  return (
    <div className="min-h-screen bg-[#020817] text-slate-100">
      <div className="mx-auto flex max-w-7xl gap-6 px-4 py-6">
        <Sidebar user={user} />
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  )
}