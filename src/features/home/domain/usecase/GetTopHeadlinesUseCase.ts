import type {
  TopHeadlinesPage,
  TopHeadlinesQuery,
  TopHeadlinesRepository,
} from '../repository/TopHeadlinesRepository'

export type GetTopHeadlinesUseCase = {
  execute(query: TopHeadlinesQuery): Promise<TopHeadlinesPage>
}

export function createGetTopHeadlinesUseCase(
  repository: TopHeadlinesRepository,
): GetTopHeadlinesUseCase {
  return {
    execute: (query) => repository.getTopHeadlines(query),
  }
}
