import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigation, type StackNavigationProp } from 'nitro-ui-navigation'
import {
  AnimationCurve,
  Image,
  Text,
  View,
  useSafeAreaInsets,
  type ViewRef,
} from 'nitro-ui-renderer'
import { useAppServices } from '../../../app/di'
import type { RootStackParamList } from '../../../app/navigation/routes'
import { APP_CONSTANTS } from '../../../core/config/constants'
import type { ActiveSpan } from '../../../core/observability'
import {
  PressableView,
  ProgressBar,
  SourceBadge,
  ToastBanner,
  colors,
  fonts,
  icons,
  radii,
  shadows,
  spacing,
  typography,
} from '../../../core/ui'
import { sanitizeDisplayText, stripHtmlEntities } from '../../../core/utils'
import { useBookmarksStore } from '../../bookmarks/presentation/store/useBookmarksStore'
import { NativeWebView, type NativeWebViewRef } from './components/NativeWebView'

type ArticleDetailProps = {
  route: { params: RootStackParamList['ArticleDetail'] }
}

function isValidHttpUrl(url: string): boolean {
  return /^https?:\/\/.+/i.test(url.trim())
}

/**
 * 1:1 port of DetailArticleActivity / activity_detail_article.xml:
 * - 70pt top source bar with dynamic elevation shadow when WebView scrolls
 * - Indeterminate black ProgressBar while page loads + telemetry span tracking
 * - Custom Nitro v1 NativeWebView (WKWebView / android.webkit.WebView) with error/retry fallback
 * - Animated 54x54 circular floating Bookmark FAB with spring feedback, "Article Bookmarked" toast,
 *   and 600ms delayed slide-down hide (hidden immediately if already bookmarked on open)
 */
export function ArticleDetailScreen({ route }: ArticleDetailProps) {
  const insets = useSafeAreaInsets()
  const navigation = useNavigation<StackNavigationProp<RootStackParamList, 'ArticleDetail'>>()
  const { logger, telemetry } = useAppServices()
  const detailLogger = useRef(logger.scope('ArticleDetail')).current
  const { article } = route.params

  const { isBookmarked, saveBookmark } = useBookmarksStore()
  const initiallyBookmarked = useRef(isBookmarked(article)).current

  const webViewRef = useRef<NativeWebViewRef>(null)
  const fabContainerRef = useRef<ViewRef>(null)
  const fabIconRef = useRef<ViewRef>(null)
  const loadSpanRef = useRef<ActiveSpan | null>(null)
  const isScrolledRef = useRef(false)
  const hasBookmarkedRef = useRef(initiallyBookmarked)
  const timersRef = useRef<Array<ReturnType<typeof setTimeout>>>([])

  const hasValidUrl = isValidHttpUrl(article.url)
  const [isLoading, setIsLoading] = useState(hasValidUrl)
  const [loadProgress, setLoadProgress] = useState(hasValidUrl ? 0.1 : 0)
  const [loadError, setLoadError] = useState<string | null>(
    hasValidUrl ? null : 'This article does not have a valid web link.',
  )
  const [isScrolled, setIsScrolled] = useState(false)
  const [bookmarkFilled, setBookmarkFilled] = useState(initiallyBookmarked)
  const [fabVisible, setFabVisible] = useState(!initiallyBookmarked)
  const [toastMessage, setToastMessage] = useState<string | null>(null)

  const scheduleTimer = useCallback((fn: () => void, delayMs: number) => {
    const id = setTimeout(fn, delayMs)
    timersRef.current.push(id)
    return id
  }, [])

  useEffect(() => {
    return () => {
      for (const timer of timersRef.current) {
        clearTimeout(timer)
      }
      timersRef.current = []
      loadSpanRef.current?.end({ cancelled: true })
      loadSpanRef.current = null
    }
  }, [])

  const handleBack = useCallback(() => {
    navigation.goBack()
  }, [navigation])

  const handleLoadStart = useCallback(() => {
    setIsLoading(true)
    setLoadProgress((prev) => (prev > 0.12 ? prev : 0.12))
    setLoadError(null)
    if (loadSpanRef.current === null) {
      loadSpanRef.current = telemetry.startSpan('webview.load')
    }
    detailLogger.debug(`Loading article URL: ${article.url}`)
  }, [article.url, detailLogger, telemetry])

  const handleProgress = useCallback((progress: number) => {
    const clamped = Math.min(1, Math.max(0, progress))
    setLoadProgress(clamped)
    if (clamped >= 1) {
      setIsLoading(false)
    } else if (clamped > 0) {
      setIsLoading(true)
    }
  }, [])

  const handleLoadEnd = useCallback(() => {
    setLoadProgress(1)
    setIsLoading(false)
    loadSpanRef.current?.end({
      source: article.source.name,
      outcome: 'success',
    })
    loadSpanRef.current = null
  }, [article.source.name])

  const handleLoadError = useCallback(
    (message: string) => {
      setIsLoading(false)
      setLoadProgress(0)
      const readable = message.trim().length > 0 ? message : 'Failed to load article page.'
      setLoadError(readable)
      loadSpanRef.current?.end({
        source: article.source.name,
        outcome: 'error',
        error: readable,
      })
      loadSpanRef.current = null
      detailLogger.warn(`WebView load error: ${readable}`)
    },
    [article.source.name, detailLogger],
  )

  const handleScroll = useCallback((scrollY: number) => {
    const nextScrolled = scrollY > 2
    if (nextScrolled !== isScrolledRef.current) {
      isScrolledRef.current = nextScrolled
      setIsScrolled(nextScrolled)
    }
  }, [])

  const handleRetry = useCallback(() => {
    if (!hasValidUrl) return
    setLoadError(null)
    setLoadProgress(0.1)
    setIsLoading(true)
    loadSpanRef.current = telemetry.startSpan('webview.load')
    webViewRef.current?.reload()
  }, [hasValidUrl, telemetry])

  const handleBookmarkPress = useCallback(() => {
    if (hasBookmarkedRef.current) return
    hasBookmarkedRef.current = true

    setBookmarkFilled(true)
    saveBookmark(article)
    setToastMessage('Article Bookmarked')
    detailLogger.info(`Bookmarked article: ${article.title}`)

    // Native spring pop on the bookmark icon (replaces Lottie bookmark animation).
    const iconView = fabIconRef.current
    if (iconView) {
      const popUp = iconView.animateSpring(0.28, 0.52, () => {
        iconView.setScale(1.25, 1.25, 1)
      })
      popUp.startAnimation()
      scheduleTimer(() => {
        const settle = iconView.animateSpring(0.28, 0.72, () => {
          iconView.setScale(1, 1, 1)
        })
        settle.startAnimation()
      }, 140)
    }

    // 1:1 with DetailArticleActivity: hide bookmark FAB after 600ms with slide-down animation.
    scheduleTimer(() => {
      const fabView = fabContainerRef.current
      if (fabView) {
        const slideOut = fabView.animate(0.38, AnimationCurve.EaseIn, () => {
          fabView.setTranslation(0, 120, 0)
          fabView.opacity = 0
        })
        slideOut.startAnimation()
        scheduleTimer(() => {
          setFabVisible(false)
        }, 400)
      } else {
        setFabVisible(false)
      }
    }, APP_CONSTANTS.BOOKMARK_HIDE_DELAY_MS)

    // Auto-dismiss editorial toast after 2.2s.
    scheduleTimer(() => {
      setToastMessage(null)
    }, 2200)
  }, [article, detailLogger, saveBookmark, scheduleTimer])

  const fallbackTitle = sanitizeDisplayText(article.title, 'Untitled Article')
  const fallbackDescription = stripHtmlEntities(article.description)

  return (
    <View layout={{ flex: 1 }} style={{ background: colors.surface }}>
      {/* 70pt Editorial Top Source Bar with dynamic scroll elevation */}
      <View
        layout={{
          paddingTop: insets.top,
          paddingLeft: insets.left + spacing.sm,
          paddingRight: insets.right + spacing.md,
          height: insets.top + 70,
          flexDirection: 'row',
          alignItems: 'center',
        }}
        style={{
          background: colors.surface,
          boxShadow: isScrolled ? shadows.header : undefined,
        }}
      >
        <PressableView
          onPress={handleBack}
          layout={{
            width: 38,
            height: 38,
            justifyContent: 'center',
            alignItems: 'center',
            marginRight: spacing.xxs,
          }}
          style={{ background: colors.surface, cornerRadius: radii.full }}
        >
          <Image
            image={icons.arrowBack}
            resizeMode="contain"
            layout={{ width: 22, height: 22 }}
            style={{ tintColor: colors.black }}
          />
        </PressableView>

        <SourceBadge
          sourceName={article.source.name}
          publishedAt={article.publishedAt}
          layout={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}
        />

        {bookmarkFilled ? (
          <View
            layout={{
              width: 32,
              height: 32,
              justifyContent: 'center',
              alignItems: 'center',
              marginLeft: spacing.xs,
            }}
          >
            <Image
              image={icons.bookmarkFilled}
              resizeMode="contain"
              layout={{ width: 20, height: 20 }}
              style={{ tintColor: colors.black }}
            />
          </View>
        ) : null}
      </View>

      {/* Deterministic WebView Loading Progress Bar */}
      <ProgressBar visible={isLoading} progress={loadProgress} height={4} />

      {/* Native WebView + Error Fallback */}
      <View layout={{ flex: 1 }}>
        {hasValidUrl ? (
          <NativeWebView
            webViewRef={webViewRef}
            url={article.url}
            onLoadStart={handleLoadStart}
            onLoadEnd={handleLoadEnd}
            onLoadError={handleLoadError}
            onProgress={handleProgress}
            onScroll={handleScroll}
            layout={{ flex: 1 }}
          />
        ) : null}

        {loadError !== null ? (
          <View
            layout={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              justifyContent: 'center',
              alignItems: 'center',
              paddingHorizontal: spacing.xl,
            }}
            style={{ background: colors.surface }}
          >
            <Text
              font={fonts.playfairBold}
              fontSize={typography.articleTitle}
              color={colors.black}
              textAlign="center"
              numberOfLines={3}
            >
              {fallbackTitle}
            </Text>

            {fallbackDescription.length > 0 ? (
              <Text
                font={fonts.notoRegular}
                fontSize={typography.body}
                color={colors.inkBody}
                textAlign="center"
                numberOfLines={5}
                layout={{ marginTop: spacing.sm }}
              >
                {fallbackDescription}
              </Text>
            ) : null}

            <Text
              font={fonts.notoRegular}
              fontSize={typography.meta}
              color={colors.statusError}
              textAlign="center"
              layout={{ marginTop: spacing.md }}
            >
              {loadError}
            </Text>

            {hasValidUrl ? (
              <PressableView
                onPress={handleRetry}
                layout={{
                  marginTop: spacing.md,
                  width: 144,
                  paddingVertical: spacing.sm,
                  alignItems: 'center',
                }}
                style={{ background: colors.black, cornerRadius: radii.full }}
              >
                <Text font={fonts.notoMedium} fontSize={typography.meta} color={colors.white}>
                  Retry
                </Text>
              </PressableView>
            ) : null}
          </View>
        ) : null}
      </View>

      {/* Floating 54x54 Circular Bookmark FAB */}
      {fabVisible ? (
        <View
          ref={fabContainerRef}
          layout={{
            position: 'absolute',
            right: insets.right + spacing.lg,
            bottom: insets.bottom + spacing.lg,
          }}
        >
          <PressableView
            onPress={handleBookmarkPress}
            pressScale={0.92}
            layout={{
              width: 54,
              height: 54,
              justifyContent: 'center',
              alignItems: 'center',
            }}
            style={{
              background: colors.white,
              cornerRadius: 27,
              boxShadow: shadows.floating,
            }}
          >
            <View ref={fabIconRef}>
              <Image
                image={bookmarkFilled ? icons.bookmarkFilled : icons.bookmark}
                resizeMode="contain"
                layout={{ width: 24, height: 24 }}
                style={{ tintColor: colors.black }}
              />
            </View>
          </PressableView>
        </View>
      ) : null}

      {/* Editorial "Article Bookmarked" Toast */}
      <ToastBanner message={toastMessage} bottomOffset={32} />
    </View>
  )
}
