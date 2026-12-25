import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'
import {
  isAnthropicConfigured,
  isDemoMode,
  isN8nOutboundConfigured,
  isSupabaseAdminConfigured,
} from '@/lib/config/env'

export const dynamic = 'force-dynamic'

interface HealthStatus {
  status: 'ok' | 'degraded' | 'down'
  mode: 'demo' | 'production'
  timestamp: string
  version: string
  checks: {
    database: 'ok' | 'demo_in_memory' | 'error'
    ai_api_configured: boolean
    n8n_configured: boolean
  }
  latency_ms: {
    database: number | null
  }
}

export async function GET() {
  const start = Date.now()
  const demo = isDemoMode()

  const health: HealthStatus = {
    status: 'ok',
    mode: demo ? 'demo' : 'production',
    timestamp: new Date().toISOString(),
    version: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? 'local',
    checks: {
      database: isSupabaseAdminConfigured() ? 'ok' : 'demo_in_memory',
      ai_api_configured: isAnthropicConfigured(),
      n8n_configured: isN8nOutboundConfigured(),
    },
    latency_ms: {
      database: null,
    },
  }

  if (isSupabaseAdminConfigured()) {
    try {
      const supabase = createAdminClient()
      const dbStart = Date.now()

      const { error } = await supabase
        .from('categories')
        .select('id')
        .limit(1)
        .single()

      health.latency_ms.database = Date.now() - dbStart

      // PGRST116 = no rows found — table exists and DB is reachable
      if (error && error.code !== 'PGRST116') {
        health.checks.database = 'error'
        health.status = 'degraded'
      }
    } catch {
      health.checks.database = 'error'
      health.status = 'down'
    }
  }

  const httpStatus =
    health.status === 'down' ? 503 : health.status === 'degraded' ? 207 : 200

  return NextResponse.json(health, {
    status: httpStatus,
    headers: {
      'Cache-Control': 'no-store',
      'X-Response-Time': `${Date.now() - start}ms`,
    },
  })
}