import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigation, type StackNavigationProp } from 'nitro-ui-navigation'
import {
  Image,
  List,
  Text,
  View,
  createListDataSource,
  useSafeAreaInsets,
  type ListItem,
  type ListRenderers,
} from 'nitro-ui-renderer'
import type { RootStackParamList } from '../../../app/navigation/routes'
import { isDevEnvironment } from '../../../core/config/env'
import {
  ArticlePreviewRow,
  ArticleSkeleton,
  PressableView,
  ProgressBar,
  colors,
  fonts,
  icons,
  prepareArticlePreview,
  radii,
  shadows,
  spacing,
  typography,
  type PreparedArticlePreview,
} from '../../../core/ui'
import type { Article } from '../domain/model/Article'
import { useTopHeadlines } from './hooks/useTopHeadlines'

type HeadlinesArticleRowData = {
  article: Article
  preview: PreparedArticlePreview
}

type HeadlinesRow = {
  skeleton: { slot: number }
  article: HeadlinesArticleRowData
  footerLoader: { pageCount: number }
  footerError: { message: string }
}

const SKELETON_ROWS: readonly ListItem<HeadlinesRow>[] = [0, 1, 2, 3].map((slot) => ({
  type: 'skeleton',
  key: `skeleton_${slot}`,
  data: { slot },
}))

function FooterLoaderCell({ onAppear }: { onAppear: () => void }) {
  useEffect(() => {
    onAppear()
  }, [onAppear])

  return (
    <View layout={{ paddingVertical: spacing.lg, alignItems: 'center' }}>
      <ProgressBar visible height={3} />
      <Text
        font={fonts.notoRegular}
        fontSize={typography.meta}
        color={colors.inkMuted}
        layout={{ marginTop: spacing.xs }}
      >
        Loading more stories…
      </Text>
    </View>
  )
}

/**
 * 1:1 port of TopHeadlinesFragment / fragment_top_headlines.xml:
 * - Editorial "Top News" header + Search icon button (+ dev long-press to open Inspector)
 * - Recycled native List with shimmer skeletons, infinite pagination, pull-to-refresh
 * - Error/retry state and floating "Back to top" pill button
 */
export function TopHeadlinesScreen() {
  const insets = useSafeAreaInsets()
  const rootNavigation = useNavigation<StackNavigationProp<RootStackParamList>>()
  const {
    articles,
    isInitialLoading,
    isRefreshing,
    isFetchingNextPage,
    isFetchNextPageError,
    hasNextPage,
    errorMessage,
    fetchNextPage,
    refetch,
  } = useTopHeadlines()

  const [showBackToTop, setShowBackToTop] = useState(false)
  const showBackToTopRef = useRef(false)
  const [anchorItem, setAnchorItem] = useState<
    { type: 'article'; key: string; alignment?: number } | undefined
  >(undefined)

  const fetchingNextRef = useRef(false)
  fetchingNextRef.current = isFetchingNextPage

  const [dataSource] = useState(() =>
    createListDataSource<HeadlinesRow>({
      isContentEqualByType: {
        skeleton: (a, b) => a.data.slot === b.data.slot,
        article: (a, b) =>
          a.data.article.id === b.data.article.id &&
          a.data.article.title === b.data.article.title &&
          a.data.article.description === b.data.article.description &&
          a.data.article.publishedAt === b.data.article.publishedAt &&
          a.data.article.urlToImage === b.data.article.urlToImage &&
          a.data.article.source.name === b.data.article.source.name,
        footerLoader: (a, b) => a.data.pageCount === b.data.pageCount,
        footerError: (a, b) => a.data.message === b.data.message,
      },
    }),
  )

  useEffect(() => {
    if (isInitialLoading) {
      dataSource.replaceData(SKELETON_ROWS)
      return
    }

    const nowMs = Date.now()
    const rows: ListItem<HeadlinesRow>[] = articles.map((article) => ({
      type: 'article',
      key: article.id,
      data: {
        article,
        preview: prepareArticlePreview(
          {
            id: article.id,
            title: article.title,
            description: article.description,
            sourceName: article.source.name,
            publishedAt: article.publishedAt,
            urlToImage: article.urlToImage,
          },
          nowMs,
        ),
      },
    }))

    if (articles.length > 0) {
      if (isFetchNextPageError) {
        rows.push({
          type: 'footerError',
          key: 'footer_error',
          data: { message: errorMessage ?? 'Could not load more stories.' },
        })
      } else if (hasNextPage) {
        rows.push({
          type: 'footerLoader',
          key: 'footer_loader',
          data: { pageCount: articles.length },
        })
      }
    }

    dataSource.replaceData(rows)
  }, [
    articles,
    dataSource,
    errorMessage,
    hasNextPage,
    isFetchNextPageError,
    isInitialLoading,
  ])

  const handleOpenArticle = useCallback(
    (article: Article) => {
      rootNavigation.push('ArticleDetail', { article })
    },
    [rootNavigation],
  )

  const handleOpenSearch = useCallback(() => {
    rootNavigation.push('Search')
  }, [rootNavigation])

  const handleOpenInspector = useCallback(() => {
    if (isDevEnvironment()) {
      rootNavigation.push('DevInspector')
    }
  }, [rootNavigation])

  const handleLoadMore = useCallback(() => {
    if (fetchingNextRef.current || !hasNextPage || isFetchNextPageError) return
    void fetchNextPage()
  }, [fetchNextPage, hasNextPage, isFetchNextPageError])

  const handleRetryNextPage = useCallback(() => {
    void fetchNextPage()
  }, [fetchNextPage])

  const handleRefresh = useCallback(() => {
    void refetch()
  }, [refetch])

  const handleIndexVisible = useCallback((index: number) => {
    if (index >= 6 && !showBackToTopRef.current) {
      showBackToTopRef.current = true
      queueMicrotask(() => setShowBackToTop(true))
    } else if (index <= 2 && showBackToTopRef.current) {
      showBackToTopRef.current = false
      queueMicrotask(() => setShowBackToTop(false))
    }
  }, [])

  const handleBackToTop = useCallback(() => {
    const first = articles[0]
    if (!first) return
    showBackToTopRef.current = false
    setShowBackToTop(false)
    setAnchorItem({ type: 'article', key: first.id, alignment: 0 })
    setTimeout(() => {
      setAnchorItem(undefined)
    }, 350)
  }, [articles])

  const renderers = useMemo<ListRenderers<HeadlinesRow>>(
    () => ({
      skeleton: () => <ArticleSkeleton />,
      article: ({ item, index }) => {
        handleIndexVisible(index)
        return (
          <ArticlePreviewRow
            article={item.data.preview}
            payload={item.data.article}
            onPressPayload={handleOpenArticle}
          />
        )
      },
      footerLoader: () => <FooterLoaderCell onAppear={handleLoadMore} />,
      footerError: ({ item }) => (
        <View layout={{ paddingVertical: spacing.lg, alignItems: 'center' }}>
          <Text
            font={fonts.notoRegular}
            fontSize={typography.meta}
            color={colors.inkMuted}
            textAlign="center"
          >
            {item.data.message}
          </Text>
          <PressableView
            onPress={handleRetryNextPage}
            layout={{
              marginTop: spacing.xs,
              paddingHorizontal: spacing.lg,
              paddingVertical: spacing.xs,
            }}
            style={{ background: colors.black, cornerRadius: radii.full }}
          >
            <Text font={fonts.notoMedium} fontSize={typography.meta} color={colors.white}>
              Retry
            </Text>
          </PressableView>
        </View>
      ),
    }),
    [handleIndexVisible, handleLoadMore, handleOpenArticle, handleRetryNextPage],
  )

  const refreshControl = useMemo(
    () => ({
      refreshing: isRefreshing,
      onRefresh: handleRefresh,
      tintColor: colors.black,
    }),
    [handleRefresh, isRefreshing],
  )

  const showFullScreenError =
    !isInitialLoading && articles.length === 0 && errorMessage !== null

  return (
    <View layout={{ flex: 1 }} style={{ background: colors.surface }}>
      {/* Editorial Top App Bar */}
      <View
        layout={{
          paddingTop: insets.top + spacing.md,
          paddingBottom: spacing.md,
          paddingLeft: insets.left + spacing.md,
          paddingRight: insets.right + spacing.md,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
        style={{ background: colors.surface }}
      >
        <PressableView
          onPress={handleOpenSearch}
          onLongPress={isDevEnvironment() ? handleOpenInspector : undefined}
          pressScale={1}
        >
          <Text
            font={fonts.playfairExtraBold}
            fontSize={typography.appBarTitle}
            color={colors.black}
          >
            Top News
          </Text>
        </PressableView>

        <PressableView
          onPress={handleOpenSearch}
          layout={{
            width: 40,
            height: 40,
            justifyContent: 'center',
            alignItems: 'center',
          }}
          style={{ background: colors.surface, cornerRadius: radii.full }}
        >
          <Image
            image={icons.search}
            resizeMode="contain"
            layout={{ width: 20, height: 20 }}
            style={{ tintColor: colors.black }}
          />
        </PressableView>
      </View>

      {/* Main Content */}
      {showFullScreenError ? (
        <View
          layout={{
            flex: 1,
            justifyContent: 'center',
            alignItems: 'center',
            paddingHorizontal: spacing.xl,
          }}
        >
          <Text
            font={fonts.notoSemiBold}
            fontSize={typography.body}
            color={colors.black}
            textAlign="center"
          >
            {errorMessage}
          </Text>
          <PressableView
            onPress={handleRefresh}
            layout={{
              marginTop: spacing.md,
              width: 150,
              paddingVertical: spacing.sm,
              alignItems: 'center',
            }}
            style={{ background: colors.black, cornerRadius: radii.full }}
          >
            <Text font={fonts.notoRegular} fontSize={typography.meta} color={colors.white}>
              Retry
            </Text>
          </PressableView>
        </View>
      ) : (
        <List
          dataSource={dataSource}
          renderers={renderers}
          anchorItem={anchorItem}
          estimatedItemSize={248}
          refreshControl={refreshControl}
          contentPadding={{
            left: spacing.md,
            right: spacing.md,
            bottom: insets.bottom + 84,
          }}
          layout={{ flex: 1 }}
        />
      )}

      {/* Floating "Back to top" pill matching fragment_top_headlines.xml */}
      {showBackToTop ? (
        <View
          layout={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: insets.bottom + spacing.md,
            alignItems: 'center',
          }}
        >
          <PressableView
            onPress={handleBackToTop}
            layout={{
              flexDirection: 'row',
              alignItems: 'center',
              paddingHorizontal: 14,
              paddingVertical: spacing.xs,
            }}
            style={{
              background: colors.white,
              cornerRadius: radii.pill,
              boxShadow: shadows.floating,
            }}
          >
            <Image
              image={icons.arrowUp}
              resizeMode="contain"
              layout={{ width: 18, height: 18 }}
              style={{ tintColor: colors.black }}
            />
            <Text
              font={fonts.notoMedium}
              fontSize={typography.body}
              color={colors.black}
              layout={{ marginLeft: spacing.xs }}
            >
              Back to top
            </Text>
          </PressableView>
        </View>
      ) : null}
    </View>
  )
}
