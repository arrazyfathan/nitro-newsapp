import { Android, iOS } from 'nitro-core'
import type { View } from 'nitro-ui-renderer/hybrids'

export * from '#nitro/WebView'

/**
 * Renderer-native WebView backed by WKWebView (iOS) and android.webkit.WebView (Android).
 */
@iOS({ language: 'swift', implementation: { className: 'HybridWebView' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridWebView' } })
export declare class WebView extends View {
  public constructor()

  /** Remote HTTP(S) URL loaded inside the native WebView. */
  url?: string

  /** Fired when a main-frame navigation starts loading. */
  onLoadStart?: () => void

  /** Fired when the main-frame page finishes loading. */
  onLoadEnd?: () => void

  /** Fired when navigation fails with an error message. */
  onLoadError?: (message: string) => void

  /** Fired as page loading progresses, from 0.0 to 1.0. */
  onProgress?: (progress: number) => void

  /** Fired as the page scrolls vertically (in logical points / dp). */
  onScroll?: (scrollY: number) => void

  /** Reloads the current page. */
  reload(): void

  /** Navigates back in web history if possible. */
  goBack(): void
}
