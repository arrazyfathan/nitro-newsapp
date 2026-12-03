import { getArticleId, type Article } from '../../../home/domain/model/Article'
import type { BookmarkRepository } from '../repository/BookmarkRepository'

export type BookmarkUseCases = {
  getBookmarks(): readonly Article[]
  getBookmarkCount(): number
  isArticleBookmarked(articleOrId: Article | string): boolean
  bookmarkArticle(article: Article): void
  removeBookmark(articleOrId: Article | string): void
  /** Toggles bookmark state and returns true if now bookmarked, false if removed. */
  toggleBookmark(article: Article): boolean
  clearBookmarks(): void
  subscribe(listener: () => void): () => void
}

function resolveId(articleOrId: Article | string): string {
  return typeof articleOrId === 'string'
    ? articleOrId.trim()
    : articleOrId.id || getArticleId(articleOrId)
}

export function createBookmarkUseCases(repository: BookmarkRepository): BookmarkUseCases {
  return {
    getBookmarks: () => repository.getAll(),
    getBookmarkCount: () => repository.getAll().length,
    isArticleBookmarked: (articleOrId) => repository.isBookmarked(resolveId(articleOrId)),
    bookmarkArticle: (article) => repository.save(article),
    removeBookmark: (articleOrId) => repository.remove(resolveId(articleOrId)),
    toggleBookmark: (article) => {
      const id = resolveId(article)
      if (repository.isBookmarked(id)) {
        repository.remove(id)
        return false
      }
      repository.save(article)
      return true
    },
    clearBookmarks: () => repository.clear(),
    subscribe: (listener) => repository.subscribe(listener),
  }
}
