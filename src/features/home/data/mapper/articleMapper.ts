import { getArticleId, type Article } from '../../domain/model/Article'
import type { ArticleDto, NewsResponseDto } from '../dto/NewsResponseDto'

const REMOVED_MARKER = '[removed]'

function cleanString(value: string | null | undefined, fallback = ''): string {
  if (typeof value !== 'string') return fallback
  return value.trim()
}

function isRemovedPlaceholder(dto: ArticleDto): boolean {
  const title = cleanString(dto.title).toLowerCase()
  const sourceName = cleanString(dto.source?.name).toLowerCase()
  const url = cleanString(dto.url).toLowerCase()
  return (
    title === REMOVED_MARKER ||
    sourceName === REMOVED_MARKER ||
    url === 'https://removed.com'
  )
}

/**
 * Maps a raw NewsAPI ArticleDto to our normalized domain Article,
 * returning null for removed or unusable placeholder entries.
 */
export function mapArticleDtoToDomain(dto: ArticleDto): Article | null {
  if (isRemovedPlaceholder(dto)) return null

  const title = cleanString(dto.title)
  const url = cleanString(dto.url)
  if (title.length === 0 && url.length === 0) return null

  const id = getArticleId({ url, title })
  if (id.length === 0) return null

  return {
    id,
    author: cleanString(dto.author),
    content: cleanString(dto.content),
    description: cleanString(dto.description),
    publishedAt: cleanString(dto.publishedAt),
    source: {
      id: cleanString(dto.source?.id),
      name: cleanString(dto.source?.name, 'Unknown Source'),
    },
    title: title.length > 0 ? title : 'Untitled Article',
    url,
    urlToImage: cleanString(dto.urlToImage),
  }
}

/**
 * Maps and deduplicates a NewsAPI NewsResponseDto into domain Articles.
 */
export function mapNewsResponseToArticles(response: NewsResponseDto): Article[] {
  const rawList = response.articles
  if (!Array.isArray(rawList)) return []

  const results: Article[] = []
  const seenIds = new Set<string>()

  for (const dto of rawList) {
    const mapped = mapArticleDtoToDomain(dto)
    if (mapped === null || seenIds.has(mapped.id)) continue
    seenIds.add(mapped.id)
    results.push(mapped)
  }

  return results
}
