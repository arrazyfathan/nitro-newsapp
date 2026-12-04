import { useCallback, useEffect, useMemo, useState } from 'react'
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
import {
  PressableView,
  colors,
  fonts,
  getRemoteImageLoader,
  icons,
  radii,
  spacing,
  typography,
} from '../../../core/ui'
import { sanitizeDisplayText } from '../../../core/utils'
import type { Article } from '../../home/domain/model/Article'
import { BookmarkGridRow, type PreparedBookmarkItem } from './components/BookmarkGridRow'
import { BookmarkLinearRow } from './components/BookmarkLinearRow'
import { useBookmarkLayoutMode, useBookmarksStore } from './store/useBookmarksStore'

type BookmarkListRow = {
  gridRow: {
    left: PreparedBookmarkItem
    right?: PreparedBookmarkItem
  }
  linearRow: {
    item: PreparedBookmarkItem
  }
}

function toPreparedBookmark(article: Article): PreparedBookmarkItem {
  return {
    article,
    id: article.id,
    title: sanitizeDisplayText(article.title, 'Untitled Article'),
    sourceName: sanitizeDisplayText(article.source.name, 'Unknown Source'),
    imageLoader: getRemoteImageLoader(article.urlToImage),
    recyclingKey: article.urlToImage || article.id,
  }
}

/**
 * 1:1 port of BookmarkFragment / fragment_bookmark.xml:
 * - Editorial "Bookmarked" app bar + persisted Grid / List segmented toggle
 * - Reactive MMKV bookmarks rendered via recycled native List (2-column Grid or Linear cards)
 * - Unbookmark action on cards and clean empty state
 */
export function BookmarksScreen() {
  const insets = useSafeAreaInsets()
  const rootNavigation = useNavigation<StackNavigationProp<RootStackParamList>>()
  const { bookmarks, removeBookmark } = useBookmarksStore()
  const { layoutMode, setLayoutMode } = useBookmarkLayoutMode()

  const [dataSource] = useState(() =>
    createListDataSource<BookmarkListRow>({
      isContentEqualByType: {
        gridRow: (a, b) =>
          a.data.left.id === b.data.left.id &&
          a.data.left.title === b.data.left.title &&
          a.data.right?.id === b.data.right?.id &&
          a.data.right?.title === b.data.right?.title,
        linearRow: (a, b) =>
          a.data.item.id === b.data.item.id &&
          a.data.item.title === b.data.item.title,
      },
    }),
  )

  useEffect(() => {
    const prepared = bookmarks.map(toPreparedBookmark)
    const rows: ListItem<BookmarkListRow>[] = []

    if (layoutMode === 'grid') {
      for (let i = 0; i < prepared.length; i += 2) {
        const left = prepared[i]!
        const right = prepared[i + 1]
        rows.push({
          type: 'gridRow',
          key: right ? `grid_${left.id}_${right.id}` : `grid_${left.id}`,
          data: { left, right },
        })
      }
    } else {
      for (const item of prepared) {
        rows.push({
          type: 'linearRow',
          key: `linear_${item.id}`,
          data: { item },
        })
      }
    }

    dataSource.replaceData(rows)
  }, [bookmarks, dataSource, layoutMode])

  const handleOpenArticle = useCallback(
    (article: Article) => {
      rootNavigation.push('ArticleDetail', { article })
    },
    [rootNavigation],
  )

  const handleRemoveBookmark = useCallback(
    (articleId: string) => {
      removeBookmark(articleId)
    },
    [removeBookmark],
  )

  const handleSelectGrid = useCallback(() => {
    setLayoutMode('grid')
  }, [setLayoutMode])

  const handleSelectList = useCallback(() => {
    setLayoutMode('list')
  }, [setLayoutMode])

  const renderers = useMemo<ListRenderers<BookmarkListRow>>(
    () => ({
      gridRow: ({ item }) => (
        <BookmarkGridRow
          left={item.data.left}
          right={item.data.right}
          onPress={handleOpenArticle}
          onRemove={handleRemoveBookmark}
        />
      ),
      linearRow: ({ item }) => (
        <BookmarkLinearRow
          item={item.data.item}
          onPress={handleOpenArticle}
          onRemove={handleRemoveBookmark}
        />
      ),
    }),
    [handleOpenArticle, handleRemoveBookmark],
  )

  const isGrid = layoutMode === 'grid'

  return (
    <View layout={{ flex: 1 }} style={{ background: colors.surface }}>
      {/* Editorial Header + Grid / List Segmented Toggle */}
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
        <Text
          font={fonts.playfairExtraBold}
          fontSize={typography.appBarTitle}
          color={colors.black}
        >
          Bookmarked
        </Text>

        <View
          layout={{
            flexDirection: 'row',
            alignItems: 'center',
            padding: 3,
          }}
          style={{
            background: colors.surfaceSubtle,
            cornerRadius: radii.md,
            cornerCurve: 'continuous',
          }}
        >
          <PressableView
            onPress={handleSelectGrid}
            pressScale={0.94}
            layout={{
              width: 42,
              height: 30,
              justifyContent: 'center',
              alignItems: 'center',
            }}
            style={{
              background: isGrid ? colors.black : colors.surfaceSubtle,
              cornerRadius: radii.sm,
            }}
          >
            <Image
              image={icons.layoutGrid}
              resizeMode="contain"
              layout={{ width: 16, height: 16 }}
              style={{ tintColor: isGrid ? colors.white : colors.inkMuted }}
            />
          </PressableView>

          <PressableView
            onPress={handleSelectList}
            pressScale={0.94}
            layout={{
              width: 42,
              height: 30,
              justifyContent: 'center',
              alignItems: 'center',
              marginLeft: 2,
            }}
            style={{
              background: !isGrid ? colors.black : colors.surfaceSubtle,
              cornerRadius: radii.sm,
            }}
          >
            <Image
              image={icons.layoutList}
              resizeMode="contain"
              layout={{ width: 16, height: 16 }}
              style={{ tintColor: !isGrid ? colors.white : colors.inkMuted }}
            />
          </PressableView>
        </View>
      </View>

      {/* Bookmarks List or Empty State */}
      {bookmarks.length === 0 ? (
        <View
          layout={{
            flex: 1,
            justifyContent: 'center',
            alignItems: 'center',
            paddingHorizontal: spacing.xl,
            paddingBottom: insets.bottom + 104,
          }}
        >
          <View
            layout={{
              width: 64,
              height: 64,
              justifyContent: 'center',
              alignItems: 'center',
              marginBottom: spacing.md,
            }}
            style={{
              background: colors.surfaceSubtle,
              cornerRadius: radii.full,
            }}
          >
            <Image
              image={icons.bookmark}
              resizeMode="contain"
              layout={{ width: 28, height: 28 }}
              style={{ tintColor: colors.inkMuted }}
            />
          </View>

          <Text
            font={fonts.playfairBold}
            fontSize={typography.articleTitle}
            color={colors.black}
            textAlign="center"
          >
            No bookmarked stories yet
          </Text>
          <Text
            font={fonts.notoRegular}
            fontSize={typography.body}
            color={colors.inkMuted}
            textAlign="center"
            layout={{ marginTop: spacing.xs }}
          >
            Tap the bookmark button while reading any article to save it here for quick access.
          </Text>
        </View>
      ) : (
        <List
          dataSource={dataSource}
          renderers={renderers}
          estimatedItemSize={isGrid ? 216 : 96}
          contentPadding={{
            left: spacing.md,
            right: spacing.md,
            bottom: insets.bottom + 104,
          }}
          layout={{ flex: 1 }}
        />
      )}
    </View>
  )
}
