import type { ScopedLogger } from '../../../../core/observability'
import type { KeyValueStorage } from '../../../../core/storage'
import { getArticleId, type Article } from '../../../home/domain/model/Article'
import type { BookmarkRepository } from '../../domain/repository/BookmarkRepository'

const BOOKMARKS_STORAGE_KEY = 'bookmarks.v1'
const SCHEMA_VERSION = 1

type BookmarksPayloadV1 = {
  version: number
  articles: Article[]
}

function isValidStoredArticle(value: unknown): value is Article {
  if (typeof value !== 'object' || value === null) return false
  const record = value as Record<string, unknown>
  return (
    typeof record.title === 'string' &&
    typeof record.url === 'string' &&
    typeof record.source === 'object' &&
    record.source !== null &&
    typeof (record.source as Record<string, unknown>).name === 'string'
  )
}

function normalizeArticle(article: Article): Article {
  const id = article.id.trim().length > 0 ? article.id.trim() : getArticleId(article)
  return {
    id,
    author: article.author ?? '',
    content: article.content ?? '',
    description: article.description ?? '',
    publishedAt: article.publishedAt ?? '',
    source: {
      id: article.source?.id ?? '',
      name: article.source?.name ?? 'Unknown Source',
    },
    title: article.title ?? '',
    url: article.url ?? '',
    urlToImage: article.urlToImage ?? '',
  }
}

/**
 * Synchronous, schema-versioned BookmarkRepository backed by KeyValueStorage (nitro-mmkv).
 * Hydrates synchronously on construction so the native tab badge renders with zero flicker.
 */
export class MmkvBookmarkRepository implements BookmarkRepository {
  private readonly storage: KeyValueStorage
  private readonly logger?: ScopedLogger
  private readonly listeners = new Set<() => void>()

  private articles: readonly Article[] = []
  private idIndex = new Set<string>()

  constructor(storage: KeyValueStorage, logger?: ScopedLogger) {
    this.storage = storage
    this.logger = logger
    this.hydrate()
  }

  getAll(): readonly Article[] {
    return this.articles
  }

  isBookmarked(articleId: string): boolean {
    const normalized = articleId.trim()
    if (normalized.length === 0) return false
    return this.idIndex.has(normalized)
  }

  save(article: Article): void {
    const normalized = normalizeArticle(article)
    if (normalized.id.length === 0) return

    const withoutExisting = this.articles.filter((item) => item.id !== normalized.id)
    const next: readonly Article[] = [normalized, ...withoutExisting]
    this.commit(next)
    this.logger?.info(`Bookmarked article: ${normalized.title}`, { id: normalized.id })
  }

  remove(articleId: string): void {
    const normalized = articleId.trim()
    if (!this.idIndex.has(normalized)) return

    const next: readonly Article[] = this.articles.filter((item) => item.id !== normalized)
    this.commit(next)
    this.logger?.info('Removed bookmark', { id: normalized })
  }

  clear(): void {
    if (this.articles.length === 0) return
    this.commit([])
    this.logger?.info('Cleared all bookmarks')
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  private hydrate(): void {
    const raw = this.storage.getString(BOOKMARKS_STORAGE_KEY)
    if (raw === undefined || raw.trim().length === 0) {
      this.articles = []
      this.idIndex = new Set()
      return
    }

    try {
      const parsed: unknown = JSON.parse(raw)
      if (
        typeof parsed !== 'object' ||
        parsed === null ||
        (parsed as BookmarksPayloadV1).version !== SCHEMA_VERSION ||
        !Array.isArray((parsed as BookmarksPayloadV1).articles)
      ) {
        throw new Error('Unexpected bookmarks schema payload')
      }

      const deduped: Article[] = []
      const seen = new Set<string>()

      for (const candidate of (parsed as BookmarksPayloadV1).articles) {
        if (!isValidStoredArticle(candidate)) continue
        const normalized = normalizeArticle(candidate)
        if (normalized.id.length === 0 || seen.has(normalized.id)) continue
        seen.add(normalized.id)
        deduped.push(normalized)
      }

      this.articles = deduped
      this.idIndex = seen
    } catch (error) {
      this.logger?.warn('Recovered from corrupted bookmarks storage payload', {
        error: error instanceof Error ? error.message : String(error),
      })
      this.storage.delete(BOOKMARKS_STORAGE_KEY)
      this.articles = []
      this.idIndex = new Set()
    }
  }

  private commit(next: readonly Article[]): void {
    this.articles = next
    this.idIndex = new Set(next.map((item) => item.id))

    const payload: BookmarksPayloadV1 = {
      version: SCHEMA_VERSION,
      articles: [...next],
    }
    this.storage.setString(BOOKMARKS_STORAGE_KEY, JSON.stringify(payload))

    for (const listener of this.listeners) {
      listener()
    }
  }
}
