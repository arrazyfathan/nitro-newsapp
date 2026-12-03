import type { Article } from '../../../home/domain/model/Article'

/**
 * Domain contract for offline bookmarked articles (replaces Room BookmarkDao + BookmarkRepository).
 */
export interface BookmarkRepository {
  getAll(): readonly Article[]
  isBookmarked(articleId: string): boolean
  save(article: Article): void
  remove(articleId: string): void
  clear(): void
  subscribe(listener: () => void): () => void
}
