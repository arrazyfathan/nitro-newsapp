import type { HttpClient } from '../../../../core/network'
import type { NewsResponseDto } from '../../../home/data/dto/NewsResponseDto'

export type FetchSearchNewsParams = {
  query: string
  pageSize?: number
  signal?: AbortSignal
}

/**
 * Remote data source for NewsAPI /v2/everything (1:1 with Android SearchNewsApiService).
 */
export class SearchRemoteDataSource {
  private readonly httpClient: HttpClient

  constructor(httpClient: HttpClient) {
    this.httpClient = httpClient
  }

  async fetchSearchNews(params: FetchSearchNewsParams): Promise<NewsResponseDto> {
    return this.httpClient.get<NewsResponseDto>('everything', {
      query: {
        q: params.query,
        sortBy: 'publishedAt',
        pageSize: params.pageSize ?? 20,
      },
      signal: params.signal,
    })
  }
}
