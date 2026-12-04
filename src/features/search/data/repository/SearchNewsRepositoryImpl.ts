import { APP_CONSTANTS } from '../../../../core/config/constants'
import { isMockMode } from '../../../../core/config/env'
import { getMockSearchResults } from '../../../../core/network'
import type { ScopedLogger, Telemetry } from '../../../../core/observability'
import { mapNewsResponseToArticles } from '../../../home/data/mapper/articleMapper'
import type {
  SearchNewsQuery,
  SearchNewsRepository,
  SearchNewsResult,
} from '../../domain/repository/SearchNewsRepository'
import type { SearchRemoteDataSource } from '../remote/SearchRemoteDataSource'

export type SearchNewsRepositoryOptions = {
  remoteDataSource: SearchRemoteDataSource
  useMockMode?: () => boolean
  logger?: ScopedLogger
  telemetry?: Telemetry
}

export class SearchNewsRepositoryImpl implements SearchNewsRepository {
  private readonly remoteDataSource: SearchRemoteDataSource
  private readonly useMockMode: () => boolean
  private readonly logger?: ScopedLogger
  private readonly telemetry?: Telemetry

  constructor(options: SearchNewsRepositoryOptions) {
    this.remoteDataSource = options.remoteDataSource
    this.useMockMode = options.useMockMode ?? isMockMode
    this.logger = options.logger
    this.telemetry = options.telemetry
  }

  async searchNews(params: SearchNewsQuery): Promise<SearchNewsResult> {
    const query = params.query.trim()

    if (this.useMockMode()) {
      const mockResponse = getMockSearchResults(query)
      const articles = mapNewsResponseToArticles(mockResponse)

      this.logger?.info(`Loaded mock search results for "${query}" (${articles.length} articles)`)
      this.telemetry?.recordHttpTransaction({
        id: `mock_search_${Date.now()}`,
        method: 'GET',
        url: `${APP_CONSTANTS.API_BASE_URL}everything?q=${encodeURIComponent(query)}`,
        status: 200,
        durationMs: 14,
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
        totalResults: mockResponse.totalResults,
        query,
      }
    }

    const response = await this.remoteDataSource.fetchSearchNews({
      query,
      signal: params.signal,
    })
    const articles = mapNewsResponseToArticles(response)
    const totalResults = response.totalResults ?? articles.length

    return {
      articles,
      totalResults,
      query,
    }
  }
}
