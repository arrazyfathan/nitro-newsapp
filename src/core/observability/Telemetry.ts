import { APP_CONSTANTS } from '../config/constants'
import type { HttpTransactionEvent } from '../network/interceptors'
import { redactMetadata, redactStringSecrets, type LogEntry } from './Logger'

export type ScreenViewEvent = {
  id: string
  routeName: string
  paramsSummary?: string
  timestamp: number
}

export type SpanEvent = {
  id: string
  name: string
  durationMs: number
  meta?: Record<string, unknown>
  timestamp: number
}

export type CapturedExceptionEvent = {
  id: string
  name: string
  message: string
  context?: Record<string, unknown>
  timestamp: number
}

export type ObservabilitySink = {
  onLog?: (entry: LogEntry) => void
  onHttpTransaction?: (event: HttpTransactionEvent) => void
  onScreenView?: (event: ScreenViewEvent) => void
  onSpan?: (event: SpanEvent) => void
  onException?: (event: CapturedExceptionEvent) => void
}

export type TelemetrySnapshot = {
  httpTransactions: readonly HttpTransactionEvent[]
  screenViews: readonly ScreenViewEvent[]
  spans: readonly SpanEvent[]
  exceptions: readonly CapturedExceptionEvent[]
}

export type ActiveSpan = {
  end: (meta?: Record<string, unknown>) => SpanEvent
}

export type TelemetryOptions = {
  maxHttpTransactions?: number
  maxScreenViews?: number
  maxSpans?: number
  maxExceptions?: number
  nowFn?: () => number
}

function defaultNow(): number {
  return typeof performance !== 'undefined' ? performance.now() : Date.now()
}

/**
 * High-resolution client telemetry & performance tracker powered by Hermes performance.now().
 * Retains bounded in-memory ring buffers for the Pluto-style Dev Inspector and dispatches
 * all events to pluggable external ObservabilitySinks (e.g., Sentry / Datadog / OTel).
 */
export class Telemetry {
  private readonly maxHttpTransactions: number
  private readonly maxScreenViews: number
  private readonly maxSpans: number
  private readonly maxExceptions: number
  private readonly nowFn: () => number
  private readonly sinks = new Set<ObservabilitySink>()
  private readonly listeners = new Set<() => void>()

  private counter = 0
  private snapshot: TelemetrySnapshot = {
    httpTransactions: [],
    screenViews: [],
    spans: [],
    exceptions: [],
  }

  constructor(options: TelemetryOptions = {}) {
    this.maxHttpTransactions =
      options.maxHttpTransactions ?? APP_CONSTANTS.TELEMETRY_HTTP_BUFFER_SIZE
    this.maxScreenViews = options.maxScreenViews ?? 50
    this.maxSpans = options.maxSpans ?? 100
    this.maxExceptions = options.maxExceptions ?? 50
    this.nowFn = options.nowFn ?? defaultNow
  }

  addSink(sink: ObservabilitySink): () => void {
    this.sinks.add(sink)
    return () => {
      this.sinks.delete(sink)
    }
  }

  recordHttpTransaction(event: HttpTransactionEvent): void {
    const sanitizedEvent: HttpTransactionEvent = {
      ...event,
      url: redactStringSecrets(event.url),
      errorMessage:
        event.errorMessage !== undefined ? redactStringSecrets(event.errorMessage) : undefined,
    }

    const next = [sanitizedEvent, ...this.snapshot.httpTransactions].slice(
      0,
      this.maxHttpTransactions,
    )
    this.updateSnapshot({ ...this.snapshot, httpTransactions: next })
    this.dispatchToSinks((sink) => sink.onHttpTransaction?.(sanitizedEvent))
  }

  trackScreenView(routeName: string, paramsSummary?: string): ScreenViewEvent {
    const event: ScreenViewEvent = {
      id: this.nextId('scr'),
      routeName,
      paramsSummary:
        paramsSummary !== undefined ? redactStringSecrets(paramsSummary) : undefined,
      timestamp: Date.now(),
    }

    const next = [event, ...this.snapshot.screenViews].slice(0, this.maxScreenViews)
    this.updateSnapshot({ ...this.snapshot, screenViews: next })
    this.dispatchToSinks((sink) => sink.onScreenView?.(event))
    return event
  }

  startSpan(name: string): ActiveSpan {
    const startedAt = this.nowFn()
    let finished = false
    let cachedEvent: SpanEvent | undefined

    return {
      end: (meta?: Record<string, unknown>): SpanEvent => {
        if (finished && cachedEvent !== undefined) {
          return cachedEvent
        }
        finished = true
        const durationMs = Math.max(0, Math.round((this.nowFn() - startedAt) * 100) / 100)
        const event: SpanEvent = {
          id: this.nextId('spn'),
          name,
          durationMs,
          meta: redactMetadata(meta),
          timestamp: Date.now(),
        }
        cachedEvent = event
        const next = [event, ...this.snapshot.spans].slice(0, this.maxSpans)
        this.updateSnapshot({ ...this.snapshot, spans: next })
        this.dispatchToSinks((sink) => sink.onSpan?.(event))
        return event
      },
    }
  }

  captureException(error: unknown, context?: Record<string, unknown>): CapturedExceptionEvent {
    const errName = error instanceof Error ? error.name : 'Error'
    const rawMessage =
      error instanceof Error
        ? error.message
        : typeof error === 'string'
          ? error
          : 'Unknown error'

    const event: CapturedExceptionEvent = {
      id: this.nextId('exc'),
      name: errName,
      message: redactStringSecrets(rawMessage),
      context: redactMetadata(context),
      timestamp: Date.now(),
    }

    const next = [event, ...this.snapshot.exceptions].slice(0, this.maxExceptions)
    this.updateSnapshot({ ...this.snapshot, exceptions: next })
    this.dispatchToSinks((sink) => sink.onException?.(event))
    return event
  }

  getAverageHttpLatencyMs(): number {
    const txs = this.snapshot.httpTransactions
    if (txs.length === 0) return 0
    const total = txs.reduce((sum, item) => sum + item.durationMs, 0)
    return Math.round(total / txs.length)
  }

  getSnapshot(): TelemetrySnapshot {
    return this.snapshot
  }

  clear(): void {
    this.updateSnapshot({
      httpTransactions: [],
      screenViews: [],
      spans: [],
      exceptions: [],
    })
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  private nextId(prefix: string): string {
    this.counter += 1
    return `${prefix}_${this.counter}`
  }

  private updateSnapshot(next: TelemetrySnapshot): void {
    this.snapshot = next
    for (const listener of this.listeners) {
      listener()
    }
  }

  private dispatchToSinks(invoke: (sink: ObservabilitySink) => void): void {
    for (const sink of this.sinks) {
      try {
        invoke(sink)
      } catch {
        // Never allow an external sink error to disrupt app execution.
      }
    }
  }
}
