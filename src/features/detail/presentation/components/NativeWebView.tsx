import type { Ref } from 'react'
import { WebViewHost, type NativeWebViewRef, type WebViewProps } from 'app-webview'

export type { NativeWebViewRef }

export type NativeWebViewProps = WebViewProps & {
  webViewRef?: Ref<NativeWebViewRef>
}

/**
 * Ergonomic React wrapper around our custom Nitro v1 native WebView module
 * (WKWebView on iOS, android.webkit.WebView on Android).
 */
export function NativeWebView({
  url,
  onLoadStart,
  onLoadEnd,
  onLoadError,
  onProgress,
  onScroll,
  layout,
  style,
  webViewRef,
  ...rest
}: NativeWebViewProps) {
  return (
    <WebViewHost
      ref={webViewRef}
      url={url}
      onLoadStart={onLoadStart}
      onLoadEnd={onLoadEnd}
      onLoadError={onLoadError}
      onProgress={onProgress}
      onScroll={onScroll}
      layout={{ flex: 1, ...layout }}
      style={style}
      {...rest}
    />
  )
}
