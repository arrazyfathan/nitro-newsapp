import { APP_CONSTANTS } from '../../../../core/config/constants'
import type { HttpAbortSignal, HttpClient } from '../../../../core/network'
import type { NewsResponseDto } from '../dto/NewsResponseDto'

export type FetchTopHeadlinesRequest = {
  page: number
  pageSize?: number
  country?: string
  signal?: HttpAbortSignal
}

/**
 * Remote data source mirroring NewsApiService (@GET("top-headlines")).
 */
export class TopHeadlinesRemoteDataSource {
  private readonly httpClient: HttpClient

  constructor(httpClient: HttpClient) {
    this.httpClient = httpClient
  }

  async fetchTopHeadlines(request: FetchTopHeadlinesRequest): Promise<NewsResponseDto> {
    return this.httpClient.get<NewsResponseDto>('top-headlines', {
      query: {
        country: request.country ?? APP_CONSTANTS.DEFAULT_COUNTRY,
        page: request.page,
        pageSize: request.pageSize ?? APP_CONSTANTS.DEFAULT_PAGE_SIZE,
      },
      signal: request.signal,
    })
  }
}
