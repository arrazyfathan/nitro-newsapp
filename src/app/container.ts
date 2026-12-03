import { APP_CONSTANTS } from '../core/config/constants'
import { getNewsApiKey } from '../core/config/env'
import {
  HttpClient,
  createApiKeyInterceptor,
  createObservabilityInterceptor,
  type HttpFetchFn,
} from '../core/network'
import {
  Logger,
  Telemetry,
  type LogLevel,
  type ObservabilitySink,
} from '../core/observability'

export type AppContainer = {
  readonly logger: Logger
  readonly telemetry: Telemetry
  readonly httpClient: HttpClient
  registerSink: (sink: ObservabilitySink) => () => void
}

export type CreateAppContainerOptions = {
  apiKeyProvider?: () => string
  fetchFn?: HttpFetchFn
  minLogLevel?: LogLevel
  consoleOutput?: boolean
  sinks?: readonly ObservabilitySink[]
}

/**
 * Pure TypeScript Dependency Injection composition root (replaces Dagger Hilt AppModule).
 * Kept free of React/native view imports so it is 100% testable in Bun.
 */
export function createAppContainer(options: CreateAppContainerOptions = {}): AppContainer {
  const logger = new Logger({
    minLevel: options.minLogLevel,
    consoleOutput: options.consoleOutput,
  })
  const telemetry = new Telemetry()

  const registerSink = (sink: ObservabilitySink): (() => void) => {
    const unsubTelemetry = telemetry.addSink(sink)
    const unsubLogger = sink.onLog ? logger.addSink(sink.onLog) : undefined
    return () => {
      unsubTelemetry()
      unsubLogger?.()
    }
  }

  if (options.sinks) {
    for (const sink of options.sinks) {
      registerSink(sink)
    }
  }

  const httpLogger = logger.scope('HttpClient')
  const apiKeyProvider = options.apiKeyProvider ?? getNewsApiKey

  const httpClient = new HttpClient({
    baseUrl: APP_CONSTANTS.API_BASE_URL,
    timeoutMs: APP_CONSTANTS.HTTP_TIMEOUT_MS,
    maxRetries: APP_CONSTANTS.HTTP_MAX_RETRIES,
    retryBaseDelayMs: APP_CONSTANTS.HTTP_RETRY_BASE_DELAY_MS,
    fetchFn: options.fetchFn,
    interceptors: [
      createApiKeyInterceptor(apiKeyProvider),
      createObservabilityInterceptor({
        onTransaction: (tx) => telemetry.recordHttpTransaction(tx),
        onLog: (level, message, meta) => httpLogger.log(level, message, meta),
      }),
    ],
  })

  return {
    logger,
    telemetry,
    httpClient,
    registerSink,
  }
}
