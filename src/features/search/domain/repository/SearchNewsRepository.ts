import type { Article } from '../../../home/domain/model/Article'

export type SearchNewsQuery = {
  query: string
  signal?: AbortSignal
}

export type SearchNewsResult = {
  articles: readonly Article[]
  totalResults: number
  query: string
}

export interface SearchNewsRepository {
  searchNews(params: SearchNewsQuery): Promise<SearchNewsResult>
}
