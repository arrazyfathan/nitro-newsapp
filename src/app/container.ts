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
import {
  MemoryKeyValueStorage,
  PreferencesStore,
  type KeyValueStorage,
} from '../core/storage'
import { MmkvBookmarkRepository } from '../features/bookmarks/data/repository/MmkvBookmarkRepository'
import type { BookmarkRepository } from '../features/bookmarks/domain/repository/BookmarkRepository'
import {
  createBookmarkUseCases,
  type BookmarkUseCases,
} from '../features/bookmarks/domain/usecase/BookmarkUseCases'
import { TopHeadlinesRemoteDataSource } from '../features/home/data/remote/TopHeadlinesRemoteDataSource'
import { TopHeadlinesRepositoryImpl } from '../features/home/data/repository/TopHeadlinesRepositoryImpl'
import type { TopHeadlinesRepository } from '../features/home/domain/repository/TopHeadlinesRepository'
import {
  createGetTopHeadlinesUseCase,
  type GetTopHeadlinesUseCase,
} from '../features/home/domain/usecase/GetTopHeadlinesUseCase'
import { SearchRemoteDataSource } from '../features/search/data/remote/SearchRemoteDataSource'
import { SearchNewsRepositoryImpl } from '../features/search/data/repository/SearchNewsRepositoryImpl'
import type { SearchNewsRepository } from '../features/search/domain/repository/SearchNewsRepository'
import {
  createSearchNewsUseCase,
  type SearchNewsUseCase,
} from '../features/search/domain/usecase/SearchNewsUseCase'

export type AppContainer = {
  readonly logger: Logger
  readonly telemetry: Telemetry
  readonly storage: KeyValueStorage
  readonly preferencesStore: PreferencesStore
  readonly httpClient: HttpClient
  readonly bookmarkRepository: BookmarkRepository
  readonly bookmarkUseCases: BookmarkUseCases
  readonly topHeadlinesRepository: TopHeadlinesRepository
  readonly getTopHeadlinesUseCase: GetTopHeadlinesUseCase
  readonly searchNewsRepository: SearchNewsRepository
  readonly searchNewsUseCase: SearchNewsUseCase
  registerSink: (sink: ObservabilitySink) => () => void
}

export type CreateAppContainerOptions = {
  apiKeyProvider?: () => string
  fetchFn?: HttpFetchFn
  storage?: KeyValueStorage
  useMockMode?: () => boolean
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
  const storage = options.storage ?? new MemoryKeyValueStorage()
  const preferencesStore = new PreferencesStore(storage)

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

  const bookmarkRepository = new MmkvBookmarkRepository(storage, logger.scope('Bookmarks'))
  const bookmarkUseCases = createBookmarkUseCases(bookmarkRepository)

  const useMockMode = options.useMockMode ?? (() => apiKeyProvider().trim().length === 0)

  const topHeadlinesRemote = new TopHeadlinesRemoteDataSource(httpClient)
  const topHeadlinesRepository = new TopHeadlinesRepositoryImpl({
    remoteDataSource: topHeadlinesRemote,
    useMockMode,
    logger: logger.scope('TopHeadlines'),
    telemetry,
  })
  const getTopHeadlinesUseCase = createGetTopHeadlinesUseCase(topHeadlinesRepository)

  const searchRemote = new SearchRemoteDataSource(httpClient)
  const searchNewsRepository = new SearchNewsRepositoryImpl({
    remoteDataSource: searchRemote,
    useMockMode,
    logger: logger.scope('SearchNews'),
    telemetry,
  })
  const searchNewsUseCase = createSearchNewsUseCase(searchNewsRepository)

  return {
    logger,
    telemetry,
    storage,
    preferencesStore,
    httpClient,
    bookmarkRepository,
    bookmarkUseCases,
    topHeadlinesRepository,
    getTopHeadlinesUseCase,
    searchNewsRepository,
    searchNewsUseCase,
    registerSink,
  }
}
