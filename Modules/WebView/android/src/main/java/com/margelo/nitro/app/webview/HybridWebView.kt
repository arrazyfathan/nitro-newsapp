package com.margelo.nitro.app.webview

import android.annotation.SuppressLint
import android.graphics.Bitmap
import android.graphics.Color
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import com.margelo.nitro.core.Callback
import com.margelo.nitro.core.callOnUI
import com.margelo.nitro.renderer.AndroidHost
import com.margelo.nitro.renderer.NativeView
import com.margelo.nitro.renderer.ViewOperations
import com.margelo.nitro.renderer.ViewState
import kotlin.math.max
import kotlin.math.roundToInt

class HybridWebView
private constructor(
  private val webView: WebView,
  override val nativeState: ViewState,
) : HybridWebViewSpec(), NativeView, ViewOperations by nativeState {
  private var loadedUrl: String? = null
  private var lastReportedScrollY: Int = -1
  private var lastReportedProgressPercent: Int = -1
  private var disposed: Boolean = false

  override var onLoadStart: Callback<() -> Unit>? = null
  override var onLoadEnd: Callback<() -> Unit>? = null
  override var onLoadError: Callback<(message: String) -> Unit>? = null
  override var onProgress: Callback<(progress: Double) -> Unit>? = null
  override var onScroll: Callback<(scrollY: Double) -> Unit>? = null

  override var url: String? = null
    set(value) {
      field = value
      if (disposed) return
      val trimmed = value?.trim().orEmpty()
      if (trimmed.isEmpty() || trimmed == loadedUrl) return
      val lower = trimmed.lowercase()
      if (!lower.startsWith("http://") && !lower.startsWith("https://")) {
        onLoadError?.callOnUI("Invalid article URL")
        onLoadEnd?.callOnUI()
        return
      }
      loadedUrl = trimmed
      lastReportedScrollY = -1
      lastReportedProgressPercent = -1
      reportProgress(8)
      webView.loadUrl(trimmed)
    }

  init {
    nativeState.bind(this)
    configureWebView()
  }

  @SuppressLint("SetJavaScriptEnabled")
  private fun configureWebView() {
    webView.setBackgroundColor(Color.WHITE)
    webView.settings.apply {
      javaScriptEnabled = true
      domStorageEnabled = true
      loadWithOverviewMode = true
      useWideViewPort = true
      mixedContentMode = WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE
    }

    webView.webViewClient = object : WebViewClient() {
      override fun shouldOverrideUrlLoading(
        view: WebView?,
        request: WebResourceRequest?,
      ): Boolean = false

      override fun onPageStarted(view: WebView?, url: String?, favicon: Bitmap?) {
        super.onPageStarted(view, url, favicon)
        if (!disposed) {
          lastReportedProgressPercent = -1
          reportProgress(10)
          onLoadStart?.callOnUI()
        }
      }

      override fun onPageFinished(view: WebView?, url: String?) {
        super.onPageFinished(view, url)
        if (!disposed) {
          reportProgress(100)
          onLoadEnd?.callOnUI()
        }
      }

      override fun onReceivedError(
        view: WebView?,
        request: WebResourceRequest?,
        error: WebResourceError?,
      ) {
        super.onReceivedError(view, request, error)
        if (!disposed && request?.isForMainFrame == true) {
          val message = error?.description?.toString()?.takeIf { it.isNotBlank() }
            ?: "Failed to load article"
          onLoadError?.callOnUI(message)
          onLoadEnd?.callOnUI()
        }
      }
    }

    webView.webChromeClient = object : WebChromeClient() {
      override fun onProgressChanged(view: WebView?, newProgress: Int) {
        super.onProgressChanged(view, newProgress)
        if (!disposed) {
          reportProgress(newProgress)
        }
      }
    }

    webView.setOnScrollChangeListener { _, _, scrollY, _, _ ->
      if (disposed) return@setOnScrollChangeListener
      val density = webView.resources.displayMetrics.density.takeIf { it > 0f } ?: 1f
      val scrollDp = max(0, (scrollY / density).roundToInt())
      if (scrollDp != lastReportedScrollY) {
        lastReportedScrollY = scrollDp
        onScroll?.callOnUI(scrollDp.toDouble())
      }
    }
  }

  private fun reportProgress(percent: Int) {
    val clamped = percent.coerceIn(0, 100)
    if (clamped == lastReportedProgressPercent) return
    lastReportedProgressPercent = clamped
    onProgress?.callOnUI(clamped / 100.0)
  }

  override fun reload() {
    if (disposed) return
    if (webView.url != null) {
      webView.reload()
    } else {
      loadedUrl?.let { webView.loadUrl(it) }
    }
  }

  override fun goBack() {
    if (!disposed && webView.canGoBack()) {
      webView.goBack()
    }
  }

  override fun dispose() {
    if (disposed) return
    disposed = true
    onLoadStart = null
    onLoadEnd = null
    onLoadError = null
    onProgress = null
    onScroll = null
    webView.setOnScrollChangeListener(null)
    webView.webChromeClient = null
    webView.webViewClient = WebViewClient()
    webView.stopLoading()
    webView.destroy()
    super.dispose()
  }

  companion object : HybridWebViewSpec.Companion {
    override fun constructor(): HybridWebView {
      val webView = WebView(AndroidHost.context)
      return HybridWebView(webView, ViewState(webView))
    }
  }
}
