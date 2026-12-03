import { APP_CONSTANTS } from '../config/constants'
import { AppError, isRetryableError, toAppError } from './AppError'

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

export type HttpAbortSignal = {
  readonly aborted: boolean
  readonly reason?: unknown
  addEventListener(type: 'abort', listener: () => void): void
  removeEventListener(type: 'abort', listener: () => void): void
}

export type HttpResponseLike = {
  readonly ok: boolean
  readonly status: number
  readonly statusText: string
  readonly url: string
  readonly headers: {
    get(name: string): string | null
  }
  text(): Promise<string>
}

export type HttpFetchFn = (
  input: string,
  init?: {
    method?: HttpMethod
    headers?: Record<string, string>
    body?: string
    signal?: AbortSignal
  },
) => Promise<HttpResponseLike>

export type QueryParams = Record<string, string | number | boolean | undefined>

export type HttpRequestOptions = {
  query?: QueryParams
  headers?: Record<string, string>
  body?: string
  timeoutMs?: number
  maxRetries?: number
  signal?: HttpAbortSignal
}

export type HttpRequestContext = {
  id: string
  method: HttpMethod
  baseUrl: string
  path: string
  query: QueryParams
  headers: Record<string, string>
  body?: string
  timeoutMs: number
  maxRetries: number
  signal?: HttpAbortSignal
  url: string
}

export type HttpResponseContext<T = unknown> = {
  request: HttpRequestContext
  status: number
  ok: boolean
  url: string
  data: T
  rawBody: string
  durationMs: number
}

export type HttpInterceptor = {
  onRequest?: (ctx: HttpRequestContext) => HttpRequestContext | Promise<HttpRequestContext>
  onResponse?: (ctx: HttpResponseContext) => void | Promise<void>
  onError?: (request: HttpRequestContext, error: AppError, durationMs: number) => void | Promise<void>
}

export type HttpClientConfig = {
  baseUrl: string
  defaultHeaders?: Record<string, string>
  timeoutMs?: number
  maxRetries?: number
  retryBaseDelayMs?: number
  interceptors?: readonly HttpInterceptor[]
  fetchFn?: HttpFetchFn
  sleepFn?: (ms: number, signal?: HttpAbortSignal) => Promise<void>
}

type NewsApiErrorBody = {
  status?: string
  code?: string
  message?: string
}

let requestCounter = 0

function nextRequestId(): string {
  requestCounter += 1
  return `req_${requestCounter}`
}

function nowMs(): number {
  return typeof performance !== 'undefined' ? performance.now() : Date.now()
}

function defaultSleep(ms: number, signal?: HttpAbortSignal): Promise<void> {
  if (signal?.aborted) {
    return Promise.reject(
      new AppError({ kind: 'cancelled', message: 'Request cancelled during retry wait' }),
    )
  }

  return new Promise((resolve, reject) => {
    const onAbort = () => {
      clearTimeout(timer)
      reject(new AppError({ kind: 'cancelled', message: 'Request cancelled during retry wait' }))
    }

    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort)
      resolve()
    }, ms)

    signal?.addEventListener('abort', onAbort)
  })
}

export function buildRequestUrl(baseUrl: string, path: string, query: QueryParams): string {
  const isAbsolute = /^https?:\/\//i.test(path)
  const normalizedBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`
  const normalizedPath = path.startsWith('/') ? path.slice(1) : path
  const url = new URL(isAbsolute ? path : `${normalizedBase}${normalizedPath}`)

  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined) {
      url.searchParams.set(key, String(value))
    }
  }
  return url.toString()
}

function tryParseErrorPayload(rawBody: string): NewsApiErrorBody | null {
  if (rawBody.trim().length === 0) return null
  try {
    const parsed: unknown = JSON.parse(rawBody)
    if (typeof parsed === 'object' && parsed !== null) {
      return parsed as NewsApiErrorBody
    }
    return null
  } catch {
    return null
  }
}

/**
 * Typed HTTP client built on NitroUI's native Hermes fetch.
 * Provides interceptors, composable timeouts + AbortSignal cancellation,
 * exponential backoff retries for transient failures, and typed AppError mapping.
 */
export class HttpClient {
  private readonly baseUrl: string
  private readonly defaultHeaders: Record<string, string>
  private readonly timeoutMs: number
  private readonly maxRetries: number
  private readonly retryBaseDelayMs: number
  private readonly interceptors: readonly HttpInterceptor[]
  private readonly fetchFn: HttpFetchFn
  private readonly sleepFn: (ms: number, signal?: HttpAbortSignal) => Promise<void>

  constructor(config: HttpClientConfig) {
    this.baseUrl = config.baseUrl
    this.defaultHeaders = {
      Accept: 'application/json',
      ...config.defaultHeaders,
    }
    this.timeoutMs = config.timeoutMs ?? APP_CONSTANTS.HTTP_TIMEOUT_MS
    this.maxRetries = config.maxRetries ?? APP_CONSTANTS.HTTP_MAX_RETRIES
    this.retryBaseDelayMs = config.retryBaseDelayMs ?? APP_CONSTANTS.HTTP_RETRY_BASE_DELAY_MS
    this.interceptors = config.interceptors ?? []
    this.fetchFn = config.fetchFn ?? ((url, init) => fetch(url, init))
    this.sleepFn = config.sleepFn ?? defaultSleep
  }

  async get<T>(path: string, options?: HttpRequestOptions): Promise<T> {
    return this.request<T>('GET', path, options)
  }

  async request<T>(method: HttpMethod, path: string, options: HttpRequestOptions = {}): Promise<T> {
    let ctx: HttpRequestContext = {
      id: nextRequestId(),
      method,
      baseUrl: this.baseUrl,
      path,
      query: { ...options.query },
      headers: { ...this.defaultHeaders, ...options.headers },
      body: options.body,
      timeoutMs: options.timeoutMs ?? this.timeoutMs,
      maxRetries: options.maxRetries ?? this.maxRetries,
      signal: options.signal,
      url: '',
    }

    ctx.url = buildRequestUrl(ctx.baseUrl, ctx.path, ctx.query)

    for (const interceptor of this.interceptors) {
      if (interceptor.onRequest) {
        ctx = await interceptor.onRequest(ctx)
        ctx.url = buildRequestUrl(ctx.baseUrl, ctx.path, ctx.query)
      }
    }

    const startedAt = nowMs()
    let attempt = 0

    while (true) {
      if (ctx.signal?.aborted) {
        const cancelled = new AppError({
          kind: 'cancelled',
          message: 'Request was cancelled before dispatch',
        })
        await this.notifyError(ctx, cancelled, nowMs() - startedAt)
        throw cancelled
      }

      try {
        const result = await this.executeOnce<T>(ctx, startedAt)
        await this.notifyResponse(result)
        return result.data
      } catch (unknownError) {
        const appError = toAppError(unknownError)
        const canRetry =
          attempt < ctx.maxRetries &&
          isRetryableError(appError) &&
          !ctx.signal?.aborted

        if (!canRetry) {
          await this.notifyError(ctx, appError, nowMs() - startedAt)
          throw appError
        }

        const backoffMs = this.retryBaseDelayMs * 2 ** attempt
        attempt += 1
        try {
          await this.sleepFn(backoffMs, ctx.signal)
        } catch (sleepErr) {
          const cancelled = toAppError(sleepErr)
          await this.notifyError(ctx, cancelled, nowMs() - startedAt)
          throw cancelled
        }
      }
    }
  }

  private async executeOnce<T>(
    ctx: HttpRequestContext,
    startedAt: number,
  ): Promise<HttpResponseContext<T>> {
    const controller = new AbortController()
    let timedOut = false

    const onExternalAbort = () => {
      controller.abort(ctx.signal?.reason)
    }

    if (ctx.signal) {
      if (ctx.signal.aborted) {
        throw new AppError({ kind: 'cancelled', message: 'Request cancelled by caller' })
      }
      ctx.signal.addEventListener('abort', onExternalAbort)
    }

    const timeoutTimer = setTimeout(() => {
      timedOut = true
      controller.abort()
    }, ctx.timeoutMs)

    try {
      const response = await this.fetchFn(ctx.url, {
        method: ctx.method,
        headers: ctx.headers,
        body: ctx.body,
        signal: controller.signal,
      })

      const rawBody = await response.text()

      if (!response.ok) {
        const apiError = tryParseErrorPayload(rawBody)
        throw new AppError({
          kind: 'http',
          status: response.status,
          apiCode: apiError?.code,
          message: apiError?.message || response.statusText || `HTTP ${response.status}`,
        })
      }

      let data: T
      try {
        data = JSON.parse(rawBody) as T
      } catch (parseErr) {
        throw new AppError({
          kind: 'parse',
          message: `Failed to parse JSON response from ${ctx.path}`,
          cause: parseErr,
        })
      }

      return {
        request: ctx,
        status: response.status,
        ok: response.ok,
        url: response.url || ctx.url,
        data,
        rawBody,
        durationMs: Math.max(0, Math.round(nowMs() - startedAt)),
      }
    } catch (error) {
      if (error instanceof AppError) {
        throw error
      }
      if (timedOut) {
        throw new AppError({
          kind: 'timeout',
          message: `Request timed out after ${ctx.timeoutMs}ms`,
          cause: error,
        })
      }
      if (ctx.signal?.aborted) {
        throw new AppError({
          kind: 'cancelled',
          message: 'Request cancelled by caller',
          cause: error,
        })
      }
      throw toAppError(error)
    } finally {
      clearTimeout(timeoutTimer)
      ctx.signal?.removeEventListener('abort', onExternalAbort)
    }
  }

  private async notifyResponse(responseCtx: HttpResponseContext): Promise<void> {
    for (const interceptor of this.interceptors) {
      if (interceptor.onResponse) {
        await interceptor.onResponse(responseCtx)
      }
    }
  }

  private async notifyError(
    request: HttpRequestContext,
    error: AppError,
    durationMs: number,
  ): Promise<void> {
    const roundedMs = Math.max(0, Math.round(durationMs))
    for (const interceptor of this.interceptors) {
      if (interceptor.onError) {
        await interceptor.onError(request, error, roundedMs)
      }
    }
  }
}
