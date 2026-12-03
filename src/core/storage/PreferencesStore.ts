import type { KeyValueStorage } from './KeyValueStorage'

export type BookmarkLayoutMode = 'grid' | 'list'

const BOOKMARK_LAYOUT_KEY = 'prefs.v1.bookmark_layout_mode'

/**
 * Persists user UI preferences (starting with the Bookmark Grid/List toggle)
 * synchronously via KeyValueStorage / nitro-mmkv with reactive subscriptions.
 */
export class PreferencesStore {
  private readonly storage: KeyValueStorage
  private readonly listeners = new Set<() => void>()
  private layoutMode: BookmarkLayoutMode

  constructor(storage: KeyValueStorage) {
    this.storage = storage
    const saved = storage.getString(BOOKMARK_LAYOUT_KEY)
    this.layoutMode = saved === 'list' ? 'list' : 'grid'
  }

  getBookmarkLayoutMode(): BookmarkLayoutMode {
    return this.layoutMode
  }

  setBookmarkLayoutMode(mode: BookmarkLayoutMode): void {
    if (this.layoutMode === mode) return
    this.layoutMode = mode
    this.storage.setString(BOOKMARK_LAYOUT_KEY, mode)
    for (const listener of this.listeners) {
      listener()
    }
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }
}
