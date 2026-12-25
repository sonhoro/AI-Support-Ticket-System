import type { N8nWebhookPayload } from '@/lib/types/n8n'
import { isN8nOutboundConfigured } from '@/lib/config/env'
import { signHmacSha256 } from '@/lib/security/hmac'

export interface N8nDispatchResult {
  sent: boolean
  skipped: boolean
  status?: number
  error?: string
}

/**
 * Dispatches an outbound webhook event to n8n with HMAC-SHA256 signature and timeout.
 * Non-blocking by design: failures are reported in the return value instead of throwing.
 */
export async function dispatchN8nEvent(
  payload: N8nWebhookPayload,
  timeoutMs = 4000
): Promise<N8nDispatchResult> {
  const url = process.env.N8N_ESCALATION_WEBHOOK_URL
  if (!isN8nOutboundConfigured() || !url) {
    return { sent: false, skipped: true }
  }

  const body = JSON.stringify(payload)
  const timestamp = payload.timestamp || new Date().toISOString()
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-N8N-Event': payload.event,
    'X-N8N-Timestamp': timestamp,
  }

  if (process.env.N8N_WEBHOOK_SECRET) {
    const signature = await signHmacSha256(
      `${timestamp}.${body}`,
      process.env.N8N_WEBHOOK_SECRET
    )
    headers['X-N8N-Signature'] = signature
  }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers,
      body,
      signal: controller.signal,
    })

    if (!res.ok) {
      return {
        sent: false,
        skipped: false,
        status: res.status,
        error: `n8n responded with HTTP ${res.status}`,
      }
    }

    return { sent: true, skipped: false, status: res.status }
  } catch (err) {
    return {
      sent: false,
      skipped: false,
      error: err instanceof Error ? err.message : 'Unknown webhook error',
    }
  } finally {
    clearTimeout(timer)
  }
}
