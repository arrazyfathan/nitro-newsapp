import { useMemo } from 'react'
import { useInfiniteQuery } from '@tanstack/react-query'
import { useAppServices } from '../../../../app/di'
import { APP_CONSTANTS } from '../../../../core/config/constants'
import { toAppError } from '../../../../core/network'
import type { Article } from '../../domain/model/Article'

export const TOP_HEADLINES_QUERY_KEY = ['top-headlines', APP_CONSTANTS.DEFAULT_COUNTRY] as const

export function useTopHeadlines() {
  const { getTopHeadlinesUseCase } = useAppServices()

  const query = useInfiniteQuery({
    queryKey: TOP_HEADLINES_QUERY_KEY,
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) =>
      getTopHeadlinesUseCase.execute({
        page: pageParam,
        pageSize: APP_CONSTANTS.DEFAULT_PAGE_SIZE,
        country: APP_CONSTANTS.DEFAULT_COUNTRY,
        signal,
      }),
    getNextPageParam: (lastPage) => (lastPage.hasMore ? lastPage.page + 1 : undefined),
    staleTime: 60_000,
    retry: false, // HttpClient handles transient retries cleanly.
  })

  // Flatten and deduplicate across page boundaries (required by NitroUI ListDataSource unique keys).
  const articles = useMemo<Article[]>(() => {
    const pages = query.data?.pages
    if (!pages) return []
    const unique: Article[] = []
    const seen = new Set<string>()
    for (const page of pages) {
      for (const article of page.articles) {
        if (seen.has(article.id)) continue
        seen.add(article.id)
        unique.push(article)
      }
    }
    return unique
  }, [query.data])

  const errorMessage = query.error ? toAppError(query.error).userMessage : null

  return {
    articles,
    isInitialLoading: query.isPending,
    isRefreshing: query.isRefetching && !query.isFetchingNextPage,
    isFetchingNextPage: query.isFetchingNextPage,
    isFetchNextPageError: query.isFetchNextPageError,
    hasNextPage: Boolean(query.hasNextPage),
    errorMessage,
    fetchNextPage: query.fetchNextPage,
    refetch: query.refetch,
  }
}
