import { ImageLoader, type ImageSource } from 'nitro-ui-renderer/hybrids'
import { APP_CONSTANTS } from '../config/constants'
import { images } from './icons'

const IMAGE_FETCH_TIMEOUT_MS = 15_000
const cache = new Map<string, ImageLoader>()

function isHttpUrl(url: string): boolean {
  return /^https?:\/\/.+/i.test(url)
}

async function loadFallbackImage(): Promise<ImageSource> {
  return images.noImage.loadImage()
}

function createRemoteLoader(url: string): ImageLoader {
  return new ImageLoader(
    async (): Promise<ImageSource> => {
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), IMAGE_FETCH_TIMEOUT_MS)
      try {
        const response = await fetch(url, { signal: controller.signal })
        if (!response.ok) {
          return await loadFallbackImage()
        }
        const buffer = await response.arrayBuffer()
        if (buffer.byteLength === 0) {
          return await loadFallbackImage()
        }
        return buffer
      } catch {
        return await loadFallbackImage()
      } finally {
        clearTimeout(timer)
      }
    },
    { allowCaching: true, decodeOnLoad: true },
  )
}

/**
 * Returns a cached NitroUI ImageLoader for a remote article image URL,
 * reusing loaders across recycled List cells and falling back to bundled no_image.jpeg.
 */
export function getRemoteImageLoader(url: string | null | undefined): ImageLoader {
  const normalized = typeof url === 'string' ? url.trim() : ''
  if (!isHttpUrl(normalized)) {
    return images.noImage
  }

  const existing = cache.get(normalized)
  if (existing !== undefined) {
    // Refresh LRU order.
    cache.delete(normalized)
    cache.set(normalized, existing)
    return existing
  }

  const loader = createRemoteLoader(normalized)
  cache.set(normalized, loader)

  if (cache.size > APP_CONSTANTS.IMAGE_CACHE_MAX_ENTRIES) {
    const oldestKey = cache.keys().next().value
    if (oldestKey !== undefined) {
      cache.delete(oldestKey)
    }
  }

  return loader
}

export function getImageLoaderCacheSize(): number {
  return cache.size
}

export function clearImageLoaderCache(): void {
  cache.clear()
}
