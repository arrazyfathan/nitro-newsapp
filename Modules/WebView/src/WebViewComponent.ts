import { registerView, viewPropsSetters, type SharedViewProps } from 'nitro-ui-renderer'
import { WebView as NativeWebViewHybrid } from './WebView.nitro'

export type NativeWebViewRef = NativeWebViewHybrid

export type WebViewProps = Omit<SharedViewProps, 'children'> & {
  url?: string
  onLoadStart?: () => void
  onLoadEnd?: () => void
  onLoadError?: (message: string) => void
  onProgress?: (progress: number) => void
  onScroll?: (scrollY: number) => void
}

declare module 'nitro-ui-renderer' {
  interface ViewDefinitionMap {
    AppWebView: { view: NativeWebViewHybrid; props: WebViewProps }
  }
}

/**
 * First-class NitroUI native WebView component registered directly with nitro-ui-renderer.
 */
export const WebViewHost = registerView('AppWebView', () => new NativeWebViewHybrid(), {
  ...viewPropsSetters,
  url: (view, url) => {
    view.url = url
  },
  onLoadStart: (view, callback) => {
    view.onLoadStart = callback
  },
  onLoadEnd: (view, callback) => {
    view.onLoadEnd = callback
  },
  onLoadError: (view, callback) => {
    view.onLoadError = callback
  },
  onProgress: (view, callback) => {
    view.onProgress = callback
  },
  onScroll: (view, callback) => {
    view.onScroll = callback
  },
})
