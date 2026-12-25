import { AIResponseSchema, type AIAnalysisResult } from '@/lib/validations/ticket'
import { isAnthropicConfigured } from '@/lib/config/env'

interface AnalyzeTicketParams {
  title: string
  description: string
}

export interface AnalyzeTicketResult {
  result: AIAnalysisResult
  provider: 'anthropic' | 'heuristic'
  isFallback: boolean
  promptTokens: number | null
  completionTokens: number | null
  latencyMs: number
  httpStatus: number
  errorMessage: string | null
  promptUser: string
}

const SYSTEM_PROMPT = `Eres un analista senior de soporte técnico.
Analiza el ticket del usuario y responde ÚNICAMENTE con un objeto JSON válido (sin markdown) con la siguiente estructura exacta:
{
  "summary": "Resumen breve y claro del problema en español",
  "classification": "billing" | "technical" | "general" | "urgent",
  "riskLevel": "low" | "medium" | "high" | "critical",
  "suggestions": ["acción concreta 1", "acción concreta 2", "acción concreta 3"]
}`

function classifyTicket(title: string, description: string): AIAnalysisResult['classification'] {
  const combined = `${title} ${description}`.toLowerCase()

  if (/(refund|invoice|charge|billing|payment|subscription|credit card|cobro|factura|reembolso|pago)/.test(combined)) {
    return 'billing'
  }

  if (/(security|hack|breach|login failed|access denied|virus|phishing|seguridad|acceso sospechoso|ciber|fuerza bruta)/.test(combined)) {
    return 'urgent'
  }

  if (/(error|bug|fail|broken|timeout|database|api|deploy|crash|caída|fallo|integración|rendimiento|500|400)/.test(combined)) {
    return 'technical'
  }

  return 'general'
}

function determineRiskLevel(title: string, description: string): AIAnalysisResult['riskLevel'] {
  const combined = `${title} ${description}`.toLowerCase()

  if (/(security|breach|data loss|down|outage|critical|suspicious|caída|pérdida de datos|sospechoso|producción|crítico)/.test(combined)) {
    return 'critical'
  }

  if (/(login|payment|refund|api|error|failing|fail|blocked|problem|bloqueado|fallo|no funciona|rechazada)/.test(combined)) {
    return 'high'
  }

  if (/(slow|degraded|delay|warning|degradado|lento|lentitud)/.test(combined)) {
    return 'medium'
  }

  return 'low'
}

function buildSuggestions(classification: AIAnalysisResult['classification'], riskLevel: AIAnalysisResult['riskLevel']): string[] {
  const base: Record<AIAnalysisResult['classification'], string[]> = {
    billing: [
      'Verificar historial de pagos y facturación del cliente.',
      'Confirmar estado del método de pago activo.',
      'Revisar si hay un bloqueo o reintento pendiente en la pasarela.',
    ],
    technical: [
      'Inspeccionar los logs del servicio afectado.',
      'Validar la causa raíz del error en el entorno reportado.',
      'Comprobar si existe una regresión de un despliegue reciente.',
    ],
    urgent: [
      'Actuar inmediatamente sobre la incidencia de seguridad.',
      'Revisar registros de acceso y alertas recientes.',
      'Coordinar mitigación y comunicación con los responsables.',
    ],
    general: [
      'Confirmar requisitos y alcance exacto de la solicitud.',
      'Resolver el caso con la documentación disponible.',
      'Escalar al equipo correspondiente si requiere aprobación.',
    ],
  }

  const suggestions = base[classification]
  if (riskLevel === 'critical') {
    return ['Priorizar atención inmediata y notificar al equipo de guardia.', ...suggestions]
  }

  return suggestions
}

export function runHeuristicAnalysis(title: string, description: string): AIAnalysisResult {
  const classification = classifyTicket(title, description)
  const riskLevel = determineRiskLevel(title, description)
  const suggestions = buildSuggestions(classification, riskLevel)

  return {
    summary: `Se identificó un caso de tipo "${classification}" con riesgo "${riskLevel}". Se recomienda revisión priorizada para minimizar impacto operativo.`,
    classification,
    suggestions,
    riskLevel,
  }
}

function extractJsonObject(text: string): unknown {
  const trimmed = text.trim()
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i)
  const candidate = fencedMatch ? fencedMatch[1].trim() : trimmed
  return JSON.parse(candidate)
}

/**
 * Analyzes a ticket with Anthropic Claude when ANTHROPIC_API_KEY is configured.
 * Falls back transparently to a deterministic heuristic analyzer (isFallback: true)
 * so the 24/7 demo never fails when external AI credentials are unavailable.
 */
export async function analyzeTicketWithAI(
  params: AnalyzeTicketParams
): Promise<AnalyzeTicketResult> {
  const promptUser = `Título del ticket: ${params.title}\n\nDescripción:\n${params.description}`
  const startTime = Date.now()

  if (!isAnthropicConfigured()) {
    const result = runHeuristicAnalysis(params.title, params.description)
    return {
      result,
      provider: 'heuristic',
      isFallback: true,
      promptTokens: null,
      completionTokens: null,
      latencyMs: Date.now() - startTime,
      httpStatus: 200,
      errorMessage: 'ANTHROPIC_API_KEY no configurada; se usó análisis heurístico de respaldo.',
      promptUser,
    }
  }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 8000)

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY!,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: process.env.ANTHROPIC_MODEL ?? 'claude-3-5-haiku-latest',
        max_tokens: 450,
        system: SYSTEM_PROMPT,
        messages: [{ role: 'user', content: promptUser }],
      }),
      signal: controller.signal,
    })

    const latencyMs = Date.now() - startTime

    if (!response.ok) {
      const errorText = await response.text().catch(() => '')
      return {
        result: runHeuristicAnalysis(params.title, params.description),
        provider: 'heuristic',
        isFallback: true,
        promptTokens: null,
        completionTokens: null,
        latencyMs,
        httpStatus: response.status,
        errorMessage: `Error de Anthropic HTTP ${response.status}: ${errorText.slice(0, 200)}`,
        promptUser,
      }
    }

    const payload = (await response.json()) as {
      content?: Array<{ type: string; text?: string }>
      usage?: { input_tokens?: number; output_tokens?: number }
    }

    const textBlock = payload.content?.find(block => block.type === 'text')?.text
    if (!textBlock) {
      throw new Error('La respuesta de Claude no contiene texto.')
    }

    const parsed = AIResponseSchema.parse(extractJsonObject(textBlock))

    return {
      result: parsed,
      provider: 'anthropic',
      isFallback: false,
      promptTokens: payload.usage?.input_tokens ?? null,
      completionTokens: payload.usage?.output_tokens ?? null,
      latencyMs,
      httpStatus: response.status,
      errorMessage: null,
      promptUser,
    }
  } catch (err) {
    return {
      result: runHeuristicAnalysis(params.title, params.description),
      provider: 'heuristic',
      isFallback: true,
      promptTokens: null,
      completionTokens: null,
      latencyMs: Date.now() - startTime,
      httpStatus: 500,
      errorMessage: err instanceof Error ? err.message : 'Error desconocido analizando ticket con IA.',
      promptUser,
    }
  } finally {
    clearTimeout(timer)
  }
}