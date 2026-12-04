import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useAppServices } from '../../../../app/di'
import { APP_CONSTANTS } from '../../../../core/config/constants'
import { isAppError } from '../../../../core/network'
import type { Article } from '../../../home/domain/model/Article'

export type UseSearchNewsResult = {
  articles: readonly Article[]
  debouncedQuery: string
  isDebouncing: boolean
  isLoading: boolean
  hasSearched: boolean
  errorMessage: string | null
  refetch: () => Promise<unknown>
}

/**
 * Real-time debounced search hook mirroring SearchActivity's 1000ms debounce,
 * minimum query length > 3 (4+ chars), and automatic AbortSignal cancellation.
 */
export function useSearchNews(rawQuery: string): UseSearchNewsResult {
  const { searchNewsUseCase } = useAppServices()
  const trimmed = rawQuery.trim()
  const [debouncedQuery, setDebouncedQuery] = useState('')

  useEffect(() => {
    if (trimmed.length < APP_CONSTANTS.SEARCH_MIN_QUERY_LENGTH) {
      setDebouncedQuery('')
      return
    }

    const timer = setTimeout(() => {
      setDebouncedQuery(trimmed)
    }, APP_CONSTANTS.SEARCH_DEBOUNCE_MS)

    return () => clearTimeout(timer)
  }, [trimmed])

  const isEligible = debouncedQuery.length >= APP_CONSTANTS.SEARCH_MIN_QUERY_LENGTH
  const isDebouncing =
    trimmed.length >= APP_CONSTANTS.SEARCH_MIN_QUERY_LENGTH && trimmed !== debouncedQuery

  const query = useQuery({
    queryKey: ['searchNews', debouncedQuery],
    enabled: isEligible,
    queryFn: ({ signal }) => searchNewsUseCase({ query: debouncedQuery, signal }),
    staleTime: 60_000,
    gcTime: 5 * 60_000,
    retry: false,
  })

  const errorMessage = query.error
    ? isAppError(query.error)
      ? query.error.message
      : query.error instanceof Error
        ? query.error.message
        : 'Unable to search articles right now.'
    : null

  return {
    articles: isEligible ? (query.data?.articles ?? []) : [],
    debouncedQuery,
    isDebouncing,
    isLoading: isEligible && query.isFetching,
    hasSearched: isEligible && query.isFetched,
    errorMessage: isEligible ? errorMessage : null,
    refetch: query.refetch,
  }
}
