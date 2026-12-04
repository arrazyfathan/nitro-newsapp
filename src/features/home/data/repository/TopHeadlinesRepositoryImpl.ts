import { APP_CONSTANTS } from '../../../../core/config/constants'
import { isMockMode } from '../../../../core/config/env'
import { getMockTopHeadlines } from '../../../../core/network'
import type { ScopedLogger, Telemetry } from '../../../../core/observability'
import type {
  TopHeadlinesPage,
  TopHeadlinesQuery,
  TopHeadlinesRepository,
} from '../../domain/repository/TopHeadlinesRepository'
import { mapNewsResponseToArticles } from '../mapper/articleMapper'
import type { TopHeadlinesRemoteDataSource } from '../remote/TopHeadlinesRemoteDataSource'

export type TopHeadlinesRepositoryOptions = {
  remoteDataSource: TopHeadlinesRemoteDataSource
  useMockMode?: () => boolean
  logger?: ScopedLogger
  telemetry?: Telemetry
}

export class TopHeadlinesRepositoryImpl implements TopHeadlinesRepository {
  private readonly remoteDataSource: TopHeadlinesRemoteDataSource
  private readonly useMockMode: () => boolean
  private readonly logger?: ScopedLogger
  private readonly telemetry?: Telemetry

  constructor(options: TopHeadlinesRepositoryOptions) {
    this.remoteDataSource = options.remoteDataSource
    this.useMockMode = options.useMockMode ?? isMockMode
    this.logger = options.logger
    this.telemetry = options.telemetry
  }

  async getTopHeadlines(query: TopHeadlinesQuery): Promise<TopHeadlinesPage> {
    const page = Math.max(1, query.page)
    const pageSize = query.pageSize ?? APP_CONSTANTS.DEFAULT_PAGE_SIZE
    const country = query.country ?? APP_CONSTANTS.DEFAULT_COUNTRY

    if (this.useMockMode()) {
      const mockResponse = getMockTopHeadlines(page, pageSize)
      const articles = mapNewsResponseToArticles(mockResponse)
      const hasMore = page * pageSize < mockResponse.totalResults

      this.logger?.info(`Loaded mock top headlines page ${page} (${articles.length} articles)`)
      this.telemetry?.recordHttpTransaction({
        id: `mock_headlines_${page}_${Date.now()}`,
        method: 'GET',
        url: `${APP_CONSTANTS.API_BASE_URL}top-headlines?country=${country}&page=${page}&pageSize=${pageSize}`,
        status: 200,
        durationMs: 12,
        source: 'mock',
        responsePreview: JSON.stringify({
          status: 'ok',
          totalResults: mockResponse.totalResults,
          articlesCount: articles.length,
        }),
        timestamp: Date.now(),
      })

      return {
        articles,
        page,
        totalResults: mockResponse.totalResults,
        hasMore,
      }
    }

    const response = await this.remoteDataSource.fetchTopHeadlines({
      page,
      pageSize,
      country,
      signal: query.signal,
    })
    const articles = mapNewsResponseToArticles(response)
    const totalResults = response.totalResults ?? articles.length
    const rawCount = Array.isArray(response.articles) ? response.articles.length : 0
    const hasMore = rawCount > 0 && page * pageSize < totalResults

    return {
      articles,
      page,
      totalResults,
      hasMore,
    }
  }
}
