export type AppErrorKind =
  | 'network'
  | 'timeout'
  | 'http'
  | 'parse'
  | 'cancelled'

export type AppErrorOptions = {
  kind: AppErrorKind
  message: string
  userMessage?: string
  status?: number
  apiCode?: string
  cause?: unknown
}

/**
 * Normalized application error hierarchy shared across Networking,
 * Repositories, ViewModels/Hooks, and Observability.
 */
export class AppError extends Error {
  readonly kind: AppErrorKind
  readonly userMessage: string
  readonly status?: number
  readonly apiCode?: string
  readonly cause?: unknown

  constructor(options: AppErrorOptions) {
    super(options.message)
    this.name = 'AppError'
    this.kind = options.kind
    this.status = options.status
    this.apiCode = options.apiCode
    this.cause = options.cause
    this.userMessage = options.userMessage ?? defaultUserMessage(options)
  }
}

function defaultUserMessage(options: AppErrorOptions): string {
  switch (options.kind) {
    case 'network':
      return 'No internet connection'
    case 'timeout':
      return 'Request timed out. Please try again.'
    case 'http':
      if (options.status === 401) {
        return 'Invalid or missing News API key.'
      }
      if (options.status === 429) {
        return 'News API rate limit reached. Please try again later.'
      }
      return options.message || `Server error (HTTP ${options.status ?? 'unknown'})`
    case 'parse':
      return 'Failed to parse server response.'
    case 'cancelled':
      return 'Request cancelled.'
  }
}

export function isAppError(value: unknown): value is AppError {
  return value instanceof AppError
}

export function isRetryableError(error: AppError): boolean {
  if (error.kind === 'network' || error.kind === 'timeout') {
    return true
  }
  if (error.kind === 'http' && error.status !== undefined) {
    return error.status === 429 || (error.status >= 500 && error.status <= 599)
  }
  return false
}

export function toAppError(error: unknown): AppError {
  if (isAppError(error)) return error

  if (error instanceof Error) {
    if (error.name === 'AbortError') {
      return new AppError({
        kind: 'cancelled',
        message: error.message || 'Request was aborted',
        cause: error,
      })
    }
    if (error.name === 'TimeoutError') {
      return new AppError({
        kind: 'timeout',
        message: error.message || 'Request timed out',
        cause: error,
      })
    }
    return new AppError({
      kind: 'network',
      message: error.message || 'Network request failed',
      cause: error,
    })
  }

  return new AppError({
    kind: 'network',
    message: typeof error === 'string' ? error : 'Unknown network error',
    cause: error,
  })
}
