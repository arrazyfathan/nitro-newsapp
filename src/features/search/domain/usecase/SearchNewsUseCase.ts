import { APP_CONSTANTS } from '../../../../core/config/constants'
import type {
  SearchNewsQuery,
  SearchNewsRepository,
  SearchNewsResult,
} from '../repository/SearchNewsRepository'

export type SearchNewsUseCase = (params: SearchNewsQuery) => Promise<SearchNewsResult>

/**
 * Pure domain use case mirroring Android GetSearchNewsUseCase + SearchActivity's
 * minimum query length rule (query.trim().length >= 4).
 */
export function createSearchNewsUseCase(repository: SearchNewsRepository): SearchNewsUseCase {
  return async (params: SearchNewsQuery): Promise<SearchNewsResult> => {
    const trimmed = params.query.trim()
    if (trimmed.length < APP_CONSTANTS.SEARCH_MIN_QUERY_LENGTH) {
      return {
        articles: [],
        totalResults: 0,
        query: trimmed,
      }
    }

    return repository.searchNews({
      query: trimmed,
      signal: params.signal,
    })
  }
}
