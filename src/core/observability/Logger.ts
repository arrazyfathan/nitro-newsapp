import { APP_CONSTANTS } from '../config/constants'
import { isDevEnvironment } from '../config/env'
import { redactUrlSecrets } from '../network/interceptors'

export type LogLevel = 'debug' | 'info' | 'warn' | 'error'

export type LogEntry = {
  id: string
  timestamp: number
  level: LogLevel
  scope: string
  message: string
  meta?: Record<string, unknown>
}

export type LoggerSink = (entry: LogEntry) => void

export type LoggerOptions = {
  minLevel?: LogLevel
  maxEntries?: number
  consoleOutput?: boolean
  sinks?: readonly LoggerSink[]
}

const LEVEL_PRIORITY: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
}

const SENSITIVE_OBJECT_KEYS = new Set([
  'apikey',
  'api_key',
  'authorization',
  'token',
  'access_token',
  'refresh_token',
  'secret',
  'password',
  'cookie',
  'set-cookie',
  'x-api-key',
])

export function redactStringSecrets(input: string): string {
  const urlRedacted = redactUrlSecrets(input)
  return urlRedacted.replace(
    /(Bearer\s+)[A-Za-z0-9\-._~+/]+=*/gi,
    '$1REDACTED',
  )
}

export function redactMetadata(
  meta: Record<string, unknown> | undefined,
  seen: WeakSet<object> = new WeakSet(),
): Record<string, unknown> | undefined {
  if (meta === undefined) return undefined
  const out: Record<string, unknown> = {}
  seen.add(meta)

  for (const [key, value] of Object.entries(meta)) {
    if (SENSITIVE_OBJECT_KEYS.has(key.toLowerCase())) {
      out[key] = 'REDACTED'
      continue
    }
    out[key] = redactValue(value, seen)
  }
  return out
}

function redactValue(value: unknown, seen: WeakSet<object>): unknown {
  if (typeof value === 'string') {
    return redactStringSecrets(value)
  }
  if (value === null || typeof value !== 'object') {
    return value
  }
  if (seen.has(value)) {
    return '[Circular]'
  }
  if (Array.isArray(value)) {
    seen.add(value)
    return value.map((item) => redactValue(item, seen))
  }
  if (value instanceof Error) {
    return {
      name: value.name,
      message: redactStringSecrets(value.message),
    }
  }
  return redactMetadata(value as Record<string, unknown>, seen)
}

interface LoggerStore {
  minLevel: LogLevel
  maxEntries: number
  consoleOutput: boolean
  entries: LogEntry[]
  counter: number
  listeners: Set<() => void>
  sinks: Set<LoggerSink>
}

export interface ScopedLogger {
  readonly scopeName: string
  debug(message: string, meta?: Record<string, unknown>): void
  info(message: string, meta?: Record<string, unknown>): void
  warn(message: string, meta?: Record<string, unknown>): void
  error(message: string, meta?: Record<string, unknown>): void
  log(level: LogLevel, message: string, meta?: Record<string, unknown>): void
  scope(childScope: string): ScopedLogger
}

/**
 * Structured logger with scoped children, automatic secret/apiKey redaction,
 * Hermes native console bridging, pluggable sinks, and a bounded ring buffer
 * for the Dev Inspector.
 */
export class Logger implements ScopedLogger {
  readonly scopeName: string
  private readonly store: LoggerStore

  constructor(options: LoggerOptions = {}, scopeName = 'App', sharedStore?: LoggerStore) {
    this.scopeName = scopeName
    this.store = sharedStore ?? {
      minLevel: options.minLevel ?? (isDevEnvironment() ? 'debug' : 'warn'),
      maxEntries: options.maxEntries ?? APP_CONSTANTS.LOG_RING_BUFFER_SIZE,
      consoleOutput: options.consoleOutput ?? true,
      entries: [],
      counter: 0,
      listeners: new Set(),
      sinks: new Set(options.sinks ?? []),
    }
  }

  scope(childScope: string): Logger {
    const nextScope = this.scopeName === 'App' ? childScope : `${this.scopeName}.${childScope}`
    return new Logger({}, nextScope, this.store)
  }

  setMinLevel(level: LogLevel): void {
    this.store.minLevel = level
  }

  addSink(sink: LoggerSink): () => void {
    this.store.sinks.add(sink)
    return () => {
      this.store.sinks.delete(sink)
    }
  }

  debug(message: string, meta?: Record<string, unknown>): void {
    this.log('debug', message, meta)
  }

  info(message: string, meta?: Record<string, unknown>): void {
    this.log('info', message, meta)
  }

  warn(message: string, meta?: Record<string, unknown>): void {
    this.log('warn', message, meta)
  }

  error(message: string, meta?: Record<string, unknown>): void {
    this.log('error', message, meta)
  }

  log(level: LogLevel, message: string, meta?: Record<string, unknown>): void {
    if (LEVEL_PRIORITY[level] < LEVEL_PRIORITY[this.store.minLevel]) {
      return
    }

    this.store.counter += 1
    const entry: LogEntry = {
      id: `log_${this.store.counter}`,
      timestamp: Date.now(),
      level,
      scope: this.scopeName,
      message: redactStringSecrets(message),
      meta: redactMetadata(meta),
    }

    const nextEntries = [entry, ...this.store.entries]
    if (nextEntries.length > this.store.maxEntries) {
      nextEntries.length = this.store.maxEntries
    }
    this.store.entries = nextEntries

    if (this.store.consoleOutput) {
      this.emitToConsole(entry)
    }

    for (const sink of this.store.sinks) {
      try {
        sink(entry)
      } catch {
        // Never allow an observability sink failure to break app execution.
      }
    }

    for (const listener of this.store.listeners) {
      listener()
    }
  }

  getEntries(): readonly LogEntry[] {
    return this.store.entries
  }

  clear(): void {
    if (this.store.entries.length === 0) return
    this.store.entries = []
    for (const listener of this.store.listeners) {
      listener()
    }
  }

  subscribe(listener: () => void): () => void {
    this.store.listeners.add(listener)
    return () => {
      this.store.listeners.delete(listener)
    }
  }

  private emitToConsole(entry: LogEntry): void {
    const prefix = `[${entry.level.toUpperCase()}][${entry.scope}]`
    const args: unknown[] = entry.meta !== undefined
      ? [prefix, entry.message, entry.meta]
      : [prefix, entry.message]

    switch (entry.level) {
      case 'debug':
        console.debug(...args)
        break
      case 'info':
        console.info(...args)
        break
      case 'warn':
        console.warn(...args)
        break
      case 'error':
        console.error(...args)
        break
    }
  }
}
