/**
 * Centralized runtime environment configuration.
 * Enables explicit dual-mode operation:
 * - Production mode when external credentials are configured
 * - Zero-config Demo mode (24/7 portfolio availability) when missing
 */
export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  )
}

export function isSupabaseAdminConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.SUPABASE_SERVICE_ROLE_KEY
  )
}

export function isAnthropicConfigured(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY)
}

export function isN8nOutboundConfigured(): boolean {
  return Boolean(process.env.N8N_ESCALATION_WEBHOOK_URL)
}

export function isN8nInboundConfigured(): boolean {
  return Boolean(process.env.N8N_WEBHOOK_SECRET)
}

export function isDemoMode(): boolean {
  if (process.env.DEMO_MODE === 'true') return true
  if (process.env.DEMO_MODE === 'false') return false
  return !isSupabaseConfigured()
}
