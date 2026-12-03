internal import Foundation
internal import NitroModules
internal import NitroUIRenderer
internal import UIKit
internal import WebKit

final class HybridWebView: HybridWebViewSpec {
  typealias AllowedChildrenType = Never

  let layoutNode = LayoutNode()
  var parentReference: (any HybridViewSpec)?
  var gestureRecognizers: [any HybridGestureRecognizerSpec] = []
  let view: WKWebView

  private let delegate = WebViewDelegate()
  private var loadedUrl: String?
  private var lastReportedScrollY: Int = -1

  var onLoadStart: (any Callback<(), Void>)?
  var onLoadEnd: (any Callback<(), Void>)?
  var onLoadError: (any Callback<(String), Void>)?
  var onScroll: (any Callback<(Double), Void>)?

  var url: String? {
    didSet {
      let trimmed = url?.trimmingCharacters(in: .whitespacesAndNewlines) ?? ""
      guard !trimmed.isEmpty, trimmed != loadedUrl else { return }
      guard let targetUrl = URL(string: trimmed),
            let scheme = targetUrl.scheme?.lowercased(),
            scheme == "http" || scheme == "https" else {
        try? onLoadError?.callSync("Invalid article URL")
        try? onLoadEnd?.callSync(())
        return
      }
      loadedUrl = trimmed
      lastReportedScrollY = -1
      view.load(URLRequest(url: targetUrl))
    }
  }

  override init() throws {
    let config = WKWebViewConfiguration()
    config.allowsInlineMediaPlayback = true
    self.view = WKWebView(frame: .zero, configuration: config)
    try super.init()

    delegate.owner = self
    view.navigationDelegate = delegate
    view.scrollView.delegate = delegate
    view.allowsBackForwardNavigationGestures = true
    view.backgroundColor = .white
    view.isOpaque = true
  }

  deinit {
    view.stopLoading()
    view.navigationDelegate = nil
    view.scrollView.delegate = nil
    onLoadStart = nil
    onLoadEnd = nil
    onLoadError = nil
    onScroll = nil
  }

  func reload() throws {
    if view.url != nil {
      view.reload()
    } else if let loadedUrl, let targetUrl = URL(string: loadedUrl) {
      view.load(URLRequest(url: targetUrl))
    }
  }

  func goBack() throws {
    if view.canGoBack {
      view.goBack()
    }
  }

  fileprivate func handleLoadStart() {
    try? onLoadStart?.callSync(())
  }

  fileprivate func handleLoadEnd() {
    try? onLoadEnd?.callSync(())
  }

  fileprivate func handleLoadError(_ error: Error) {
    let nsError = error as NSError
    if nsError.domain == NSURLErrorDomain && nsError.code == NSURLErrorCancelled {
      return
    }
    try? onLoadError?.callSync(error.localizedDescription)
    try? onLoadEnd?.callSync(())
  }

  fileprivate func handleScroll(_ offsetY: CGFloat) {
    let clamped = max(0, Int(offsetY.rounded()))
    guard clamped != lastReportedScrollY else { return }
    lastReportedScrollY = clamped
    try? onScroll?.callSync(Double(clamped))
  }
}

private final class WebViewDelegate: NSObject, WKNavigationDelegate, UIScrollViewDelegate {
  weak var owner: HybridWebView?

  func webView(_ webView: WKWebView, didStartProvisionalNavigation navigation: WKNavigation!) {
    owner?.handleLoadStart()
  }

  func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
    owner?.handleLoadEnd()
  }

  func webView(
    _ webView: WKWebView,
    didFail navigation: WKNavigation!,
    withError error: Error
  ) {
    owner?.handleLoadError(error)
  }

  func webView(
    _ webView: WKWebView,
    didFailProvisionalNavigation navigation: WKNavigation!,
    withError error: Error
  ) {
    owner?.handleLoadError(error)
  }

  func scrollViewDidScroll(_ scrollView: UIScrollView) {
    owner?.handleScroll(scrollView.contentOffset.y)
  }
}
