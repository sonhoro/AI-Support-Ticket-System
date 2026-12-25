import { NextRequest, NextResponse } from 'next/server'
import { getAuthenticatedUser } from '@/lib/mock/auth'
import { getMetrics } from '@/lib/mock/store'

export async function GET(request: NextRequest) {
  const user = await getAuthenticatedUser(request)
  if (!user) {
    return NextResponse.json({ error: 'No autorizado.' }, { status: 401 })
  }

  return NextResponse.json({ metrics: getMetrics() })
}
