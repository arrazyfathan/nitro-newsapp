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
  private var progressObservation: NSKeyValueObservation?
  private var loadedUrl: String?
  private var lastReportedScrollY: Int = -1
  private var lastReportedProgressPercent: Int = -1

  var onLoadStart: (any Callback<(), Void>)?
  var onLoadEnd: (any Callback<(), Void>)?
  var onLoadError: (any Callback<(String), Void>)?
  var onProgress: (any Callback<(Double), Void>)?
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
      lastReportedProgressPercent = -1
      handleProgress(0.08)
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

    progressObservation = view.observe(\.estimatedProgress, options: [.new]) { [weak self] webView, _ in
      let progress = webView.estimatedProgress
      DispatchQueue.main.async {
        self?.handleProgress(progress)
      }
    }
  }

  deinit {
    progressObservation?.invalidate()
    progressObservation = nil
    view.stopLoading()
    view.navigationDelegate = nil
    view.scrollView.delegate = nil
    onLoadStart = nil
    onLoadEnd = nil
    onLoadError = nil
    onProgress = nil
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
    lastReportedProgressPercent = -1
    handleProgress(0.1)
    try? onLoadStart?.callSync(())
  }

  fileprivate func handleLoadEnd() {
    handleProgress(1.0)
    try? onLoadEnd?.callSync(())
  }

  fileprivate func handleProgress(_ progress: Double) {
    let clamped = min(1.0, max(0.0, progress))
    let percent = Int((clamped * 100.0).rounded())
    guard percent != lastReportedProgressPercent else { return }
    lastReportedProgressPercent = percent
    try? onProgress?.callSync(clamped)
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
