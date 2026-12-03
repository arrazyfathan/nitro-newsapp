import type { AppError } from './AppError'
import type { HttpInterceptor, HttpRequestContext, HttpResponseContext } from './HttpClient'

const SENSITIVE_QUERY_KEYS = new Set([
  'apikey',
  'api_key',
  'token',
  'access_token',
  'key',
  'secret',
])

const SENSITIVE_HEADER_KEYS = new Set([
  'authorization',
  'x-api-key',
  'cookie',
  'set-cookie',
])

/**
 * Redacts sensitive query parameters (such as NewsAPI's `apiKey`) from URLs
 * before emitting to logs or in-app telemetry buffers.
 */
export function redactUrlSecrets(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl)
    for (const key of Array.from(parsed.searchParams.keys())) {
      if (SENSITIVE_QUERY_KEYS.has(key.toLowerCase())) {
        parsed.searchParams.set(key, 'REDACTED')
      }
    }
    return parsed.toString()
  } catch {
    return rawUrl.replace(
      /([?&](?:apiKey|api_key|apikey|token|access_token|secret)=)[^&\s]+/gi,
      '$1REDACTED',
    )
  }
}

export function redactHeaders(headers: Record<string, string>): Record<string, string> {
  const sanitized: Record<string, string> = {}
  for (const [key, value] of Object.entries(headers)) {
    sanitized[key] = SENSITIVE_HEADER_KEYS.has(key.toLowerCase()) ? 'REDACTED' : value
  }
  return sanitized
}

/**
 * Injects the NewsAPI `apiKey` query parameter automatically onto outgoing requests.
 */
export function createApiKeyInterceptor(getApiKey: () => string): HttpInterceptor {
  return {
    onRequest(ctx) {
      const apiKey = getApiKey().trim()
      if (apiKey.length === 0) return ctx
      return {
        ...ctx,
        query: {
          ...ctx.query,
          apiKey,
        },
      }
    },
  }
}

export type HttpTransactionEvent = {
  id: string
  method: string
  url: string
  status?: number
  durationMs: number
  source: 'live' | 'mock'
  errorKind?: AppError['kind']
  errorMessage?: string
  responsePreview?: string
  timestamp: number
}

export type HttpObservabilityHooks = {
  onTransaction: (event: HttpTransactionEvent) => void
  onLog?: (level: 'debug' | 'info' | 'warn' | 'error', message: string, meta?: Record<string, unknown>) => void
}

const MAX_PREVIEW_CHARS = 800

function truncatePreview(body: string): string {
  if (body.length <= MAX_PREVIEW_CHARS) return body
  return `${body.slice(0, MAX_PREVIEW_CHARS)}…`
}

/**
 * Emits sanitized request/response/error observability events for Logger & Telemetry.
 */
export function createObservabilityInterceptor(hooks: HttpObservabilityHooks): HttpInterceptor {
  return {
    onRequest(ctx: HttpRequestContext) {
      const safeUrl = redactUrlSecrets(ctx.url)
      hooks.onLog?.('debug', `HTTP → ${ctx.method} ${safeUrl}`, {
        requestId: ctx.id,
        headers: redactHeaders(ctx.headers),
      })
      return ctx
    },

    onResponse(res: HttpResponseContext) {
      const safeUrl = redactUrlSecrets(res.url || res.request.url)
      hooks.onLog?.('info', `HTTP ← ${res.status} ${res.request.method} ${safeUrl} (${res.durationMs}ms)`, {
        requestId: res.request.id,
        status: res.status,
        durationMs: res.durationMs,
      })
      hooks.onTransaction({
        id: res.request.id,
        method: res.request.method,
        url: safeUrl,
        status: res.status,
        durationMs: res.durationMs,
        source: 'live',
        responsePreview: truncatePreview(res.rawBody),
        timestamp: Date.now(),
      })
    },

    onError(request: HttpRequestContext, error: AppError, durationMs: number) {
      const safeUrl = redactUrlSecrets(request.url)
      const level = error.kind === 'cancelled' ? 'debug' : 'error'
      hooks.onLog?.(level, `HTTP ✕ ${request.method} ${safeUrl} [${error.kind}] (${durationMs}ms)`, {
        requestId: request.id,
        status: error.status,
        errorKind: error.kind,
        message: error.message,
      })
      hooks.onTransaction({
        id: request.id,
        method: request.method,
        url: safeUrl,
        status: error.status,
        durationMs,
        source: 'live',
        errorKind: error.kind,
        errorMessage: error.userMessage,
        timestamp: Date.now(),
      })
    },
  }
}
