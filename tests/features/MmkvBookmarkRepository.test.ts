import { describe, expect, test } from 'bun:test'
import { Logger } from '../../src/core/observability'
import { PreferencesStore } from '../../src/core/storage'
import { MmkvBookmarkRepository } from '../../src/features/bookmarks/data/repository/MmkvBookmarkRepository'
import { createBookmarkUseCases } from '../../src/features/bookmarks/domain/usecase/BookmarkUseCases'
import { getArticleId, type Article } from '../../src/features/home/domain/model/Article'
import { InMemoryStorage } from '../helpers/InMemoryStorage'

function makeArticle(overrides: Partial<Article> = {}): Article {
  const url = overrides.url ?? 'https://example.com/article-1'
  const title = overrides.title ?? 'Sample Headline'
  return {
    id: overrides.id ?? getArticleId({ url, title }),
    author: overrides.author ?? 'Jane Doe',
    content: overrides.content ?? 'Full content...',
    description: overrides.description ?? 'Summary description',
    publishedAt: overrides.publishedAt ?? '2026-12-03T08:00:00Z',
    source: overrides.source ?? { id: 'guardian', name: 'The Guardian' },
    title,
    url,
    urlToImage: overrides.urlToImage ?? 'https://example.com/img.jpg',
  }
}

describe('MmkvBookmarkRepository & BookmarkUseCases', () => {
  test('saves, deduplicates, persists across re-hydration, and removes bookmarks', () => {
    const storage = new InMemoryStorage()
    const repo = new MmkvBookmarkRepository(storage)
    const useCases = createBookmarkUseCases(repo)

    const a1 = makeArticle({ url: 'https://news.test/1', title: 'First' })
    const a2 = makeArticle({ url: 'https://news.test/2', title: 'Second' })

    let notifications = 0
    const unsub = useCases.subscribe(() => {
      notifications += 1
    })

    useCases.bookmarkArticle(a1)
    useCases.bookmarkArticle(a2)
    // Saving a1 again deduplicates and promotes it to the top.
    useCases.bookmarkArticle(a1)

    expect(useCases.getBookmarkCount()).toBe(2)
    expect(useCases.getBookmarks().map((a) => a.title)).toEqual(['First', 'Second'])
    expect(useCases.isArticleBookmarked(a1)).toBe(true)
    expect(useCases.isArticleBookmarked('https://news.test/2')).toBe(true)
    expect(notifications).toBe(3)

    // Synchronous re-hydration on fresh instance simulates app restart.
    const rehydrated = new MmkvBookmarkRepository(storage)
    expect(rehydrated.getAll().map((a) => a.title)).toEqual(['First', 'Second'])
    expect(rehydrated.isBookmarked('https://news.test/1')).toBe(true)

    // Toggle removes existing bookmark.
    const nextState = useCases.toggleBookmark(a1)
    expect(nextState).toBe(false)
    expect(useCases.getBookmarkCount()).toBe(1)
    expect(useCases.isArticleBookmarked(a1)).toBe(false)

    // Toggle adds it back.
    expect(useCases.toggleBookmark(a1)).toBe(true)
    expect(useCases.getBookmarkCount()).toBe(2)

    unsub()
    useCases.clearBookmarks()
    expect(useCases.getBookmarkCount()).toBe(0)
  })

  test('recovers safely from corrupted JSON payload in storage', () => {
    const storage = new InMemoryStorage()
    const logger = new Logger({ minLevel: 'debug', consoleOutput: false })
    storage.setString('bookmarks.v1', '{not valid json')

    const repo = new MmkvBookmarkRepository(storage, logger.scope('Bookmarks'))
    expect(repo.getAll()).toEqual([])
    expect(storage.contains('bookmarks.v1')).toBe(false)
    expect(logger.getEntries()[0]?.level).toBe('warn')
  })

  test('recovers safely from unsupported schema version payload', () => {
    const storage = new InMemoryStorage()
    storage.setString('bookmarks.v1', JSON.stringify({ version: 99, articles: [] }))

    const repo = new MmkvBookmarkRepository(storage)
    expect(repo.getAll()).toEqual([])
    expect(storage.contains('bookmarks.v1')).toBe(false)
  })
})

describe('PreferencesStore', () => {
  test('defaults to grid mode, persists changes, and notifies listeners', () => {
    const storage = new InMemoryStorage()
    const prefs = new PreferencesStore(storage)

    expect(prefs.getBookmarkLayoutMode()).toBe('grid')

    let updates = 0
    const unsub = prefs.subscribe(() => {
      updates += 1
    })

    prefs.setBookmarkLayoutMode('grid') // no-op
    expect(updates).toBe(0)

    prefs.setBookmarkLayoutMode('list')
    expect(updates).toBe(1)
    expect(prefs.getBookmarkLayoutMode()).toBe('list')

    // Persisted across restart
    const rehydrated = new PreferencesStore(storage)
    expect(rehydrated.getBookmarkLayoutMode()).toBe('list')

    unsub()
  })
})
