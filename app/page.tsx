import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { getCurrentUserFromCookies } from '@/lib/mock/auth'

export default async function RootPage() {
  const cookieStore = await cookies()
  const user = await getCurrentUserFromCookies(cookieStore)

  redirect(user ? '/dashboard' : '/login')
}