import { useCallback, useSyncExternalStore } from 'react'
import { useAppServices } from '../../../../app/di'
import type { BookmarkLayoutMode } from '../../../../core/storage'
import type { Article } from '../../../home/domain/model/Article'

export type UseBookmarksStoreResult = {
  bookmarks: readonly Article[]
  count: number
  isBookmarked: (articleOrId: Article | string) => boolean
  saveBookmark: (article: Article) => void
  removeBookmark: (articleOrId: Article | string) => void
  toggleBookmark: (article: Article) => boolean
  clearBookmarks: () => void
}

/**
 * Reactive bookmarks store built on React's useSyncExternalStore.
 * Synchronizes native Tab.Screen badge, BookmarksScreen, and ArticleDetailScreen
 * instantaneously with zero async flicker.
 */
export function useBookmarksStore(): UseBookmarksStoreResult {
  const { bookmarkUseCases } = useAppServices()

  const bookmarks = useSyncExternalStore(
    bookmarkUseCases.subscribe,
    bookmarkUseCases.getBookmarks,
  )

  const isBookmarked = useCallback(
    (articleOrId: Article | string) => bookmarkUseCases.isArticleBookmarked(articleOrId),
    [bookmarkUseCases, bookmarks],
  )

  const saveBookmark = useCallback(
    (article: Article) => bookmarkUseCases.bookmarkArticle(article),
    [bookmarkUseCases],
  )

  const removeBookmark = useCallback(
    (articleOrId: Article | string) => bookmarkUseCases.removeBookmark(articleOrId),
    [bookmarkUseCases],
  )

  const toggleBookmark = useCallback(
    (article: Article) => bookmarkUseCases.toggleBookmark(article),
    [bookmarkUseCases],
  )

  const clearBookmarks = useCallback(
    () => bookmarkUseCases.clearBookmarks(),
    [bookmarkUseCases],
  )

  return {
    bookmarks,
    count: bookmarks.length,
    isBookmarked,
    saveBookmark,
    removeBookmark,
    toggleBookmark,
    clearBookmarks,
  }
}

export function useBookmarkLayoutMode(): {
  layoutMode: BookmarkLayoutMode
  setLayoutMode: (mode: BookmarkLayoutMode) => void
} {
  const { preferencesStore } = useAppServices()

  const subscribe = useCallback(
    (listener: () => void) => preferencesStore.subscribe(listener),
    [preferencesStore],
  )
  const getSnapshot = useCallback(
    () => preferencesStore.getBookmarkLayoutMode(),
    [preferencesStore],
  )

  const layoutMode = useSyncExternalStore(subscribe, getSnapshot)
  const setLayoutMode = useCallback(
    (mode: BookmarkLayoutMode) => preferencesStore.setBookmarkLayoutMode(mode),
    [preferencesStore],
  )

  return { layoutMode, setLayoutMode }
}
