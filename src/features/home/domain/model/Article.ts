export type ArticleSource = {
  id: string
  name: string
}

/**
 * Unified Article domain model shared across Top Headlines, Search, Bookmarks, and Detail.
 * Migrated 1:1 from com.arrazyfathan.home.domain.model.Article.
 */
export type Article = {
  id: string
  author: string
  content: string
  description: string
  publishedAt: string
  source: ArticleSource
  title: string
  url: string
  urlToImage: string
}

/**
 * Deterministic stable identity key for an article (used for List keys,
 * deduplication, and offline bookmark lookup).
 */
export function getArticleId(article: Pick<Article, 'url' | 'title'>): string {
  const normalizedUrl = article.url.trim()
  if (normalizedUrl.length > 0) return normalizedUrl
  return article.title.trim()
}
