import type { HttpAbortSignal } from '../../../../core/network'
import type { Article } from '../model/Article'

export type TopHeadlinesQuery = {
  page: number
  pageSize?: number
  country?: string
  signal?: HttpAbortSignal
}

export type TopHeadlinesPage = {
  articles: Article[]
  page: number
  totalResults: number
  hasMore: boolean
}

export interface TopHeadlinesRepository {
  getTopHeadlines(query: TopHeadlinesQuery): Promise<TopHeadlinesPage>
}
