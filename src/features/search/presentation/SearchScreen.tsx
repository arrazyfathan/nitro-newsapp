import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigation, type StackNavigationProp } from 'nitro-ui-navigation'
import {
  Image,
  Keyboard,
  List,
  Text,
  TextInput,
  View,
  createListDataSource,
  useKeyboardInset,
  useSafeAreaInsets,
  type ListItem,
  type ListRenderers,
  type TextInputChange,
  type TextInputRef,
} from 'nitro-ui-renderer'
import type { RootStackParamList } from '../../../app/navigation/routes'
import { APP_CONSTANTS } from '../../../core/config/constants'
import {
  ArticlePreviewRow,
  PressableView,
  ProgressBar,
  colors,
  fonts,
  icons,
  prepareArticlePreview,
  radii,
  spacing,
  typography,
  type PreparedArticlePreview,
} from '../../../core/ui'
import type { Article } from '../../home/domain/model/Article'
import { useSearchNews } from './hooks/useSearchNews'

type SearchRow = {
  article: {
    article: Article
    preview: PreparedArticlePreview
  }
}

/**
 * 1:1 port of SearchActivity / activity_search.xml:
 * - Auto-focused native TextInput with clear button & 1000ms debounced search (4+ chars)
 * - Indeterminate black ProgressBar while querying NewsAPI /v2/everything
 * - Recycled native List with ArticlePreviewRow, keyboard dismissal, and keyboard inset padding
 */
export function SearchScreen() {
  const insets = useSafeAreaInsets()
  const keyboardInset = useKeyboardInset()
  const navigation = useNavigation<StackNavigationProp<RootStackParamList, 'Search'>>()

  const inputRef = useRef<TextInputRef>(null)
  const [queryText, setQueryText] = useState('')

  const {
    articles,
    debouncedQuery,
    isDebouncing,
    isLoading,
    hasSearched,
    errorMessage,
    refetch,
  } = useSearchNews(queryText)

  // Auto-focus search input shortly after transition settles (mirrors SearchActivity.showKeyboard).
  useEffect(() => {
    const timer = setTimeout(() => {
      inputRef.current?.focus()
    }, 150)
    return () => {
      clearTimeout(timer)
      Keyboard.dismiss()
    }
  }, [])

  const [dataSource] = useState(() =>
    createListDataSource<SearchRow>({
      isContentEqualByType: {
        article: (a, b) =>
          a.data.article.id === b.data.article.id &&
          a.data.article.title === b.data.article.title &&
          a.data.article.description === b.data.article.description &&
          a.data.article.publishedAt === b.data.article.publishedAt &&
          a.data.article.urlToImage === b.data.article.urlToImage &&
          a.data.article.source.name === b.data.article.source.name,
      },
    }),
  )

  useEffect(() => {
    const nowMs = Date.now()
    const rows: ListItem<SearchRow>[] = articles.map((article) => ({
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
    dataSource.replaceData(rows)
  }, [articles, dataSource])

  const handleBack = useCallback(() => {
    Keyboard.dismiss()
    navigation.goBack()
  }, [navigation])

  const handleTextChanged = useCallback((change: TextInputChange) => {
    setQueryText(change.text)
  }, [])

  const handleClear = useCallback(() => {
    inputRef.current?.setText('')
    setQueryText('')
    inputRef.current?.focus()
  }, [])

  const handleOpenArticle = useCallback(
    (article: Article) => {
      Keyboard.dismiss()
      navigation.push('ArticleDetail', { article })
    },
    [navigation],
  )

  const handleRetry = useCallback(() => {
    void refetch()
  }, [refetch])

  const renderers = useMemo<ListRenderers<SearchRow>>(
    () => ({
      article: ({ item }) => (
        <ArticlePreviewRow
          article={item.data.preview}
          payload={item.data.article}
          onPressPayload={handleOpenArticle}
        />
      ),
    }),
    [handleOpenArticle],
  )

  const trimmed = queryText.trim()
  const showEmptyPrompt = trimmed.length < APP_CONSTANTS.SEARCH_MIN_QUERY_LENGTH
  const showNoResults =
    !showEmptyPrompt &&
    !isLoading &&
    !isDebouncing &&
    hasSearched &&
    errorMessage === null &&
    articles.length === 0

  return (
    <View layout={{ flex: 1 }} style={{ background: colors.surface }}>
      {/* Header + Search Bar */}
      <View
        layout={{
          paddingTop: insets.top + spacing.sm,
          paddingBottom: spacing.sm,
          paddingLeft: insets.left + spacing.md,
          paddingRight: insets.right + spacing.md,
        }}
        style={{ background: colors.surface }}
      >
        <View layout={{ flexDirection: 'row', alignItems: 'center' }}>
          <PressableView
            onPress={handleBack}
            layout={{
              width: 36,
              height: 36,
              justifyContent: 'center',
              alignItems: 'center',
              marginRight: spacing.xs,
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

          <Text
            font={fonts.playfairExtraBold}
            fontSize={typography.appBarTitle}
            color={colors.black}
          >
            Search News
          </Text>
        </View>

        <View
          layout={{
            flexDirection: 'row',
            alignItems: 'center',
            height: 52,
            marginTop: spacing.sm,
            paddingHorizontal: spacing.sm,
          }}
          style={{
            background: colors.surfaceSubtle,
            cornerRadius: radii.md,
            cornerCurve: 'continuous',
          }}
        >
          <Image
            image={icons.search}
            resizeMode="contain"
            layout={{ width: 18, height: 18, marginRight: spacing.xs }}
            style={{ tintColor: colors.inkMuted }}
          />

          <TextInput
            ref={inputRef}
            placeholder="Search News"
            onTextChanged={handleTextChanged}
            layout={{ flex: 1, height: 44 }}
          />

          {queryText.length > 0 ? (
            <PressableView
              onPress={handleClear}
              layout={{
                width: 32,
                height: 32,
                justifyContent: 'center',
                alignItems: 'center',
                marginLeft: spacing.xxs,
              }}
              style={{ background: colors.surfaceSubtle, cornerRadius: radii.full }}
            >
              <Image
                image={icons.close}
                resizeMode="contain"
                layout={{ width: 16, height: 16 }}
                style={{ tintColor: colors.inkMuted }}
              />
            </PressableView>
          ) : null}
        </View>
      </View>

      {/* Indeterminate Search Progress Bar */}
      <ProgressBar visible={isLoading || isDebouncing} height={4} />

      {/* Body States */}
      {errorMessage !== null ? (
        <View
          layout={{
            flex: 1,
            justifyContent: 'center',
            alignItems: 'center',
            paddingHorizontal: spacing.xl,
            paddingBottom: keyboardInset,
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
            onPress={handleRetry}
            layout={{
              marginTop: spacing.md,
              width: 140,
              paddingVertical: spacing.sm,
              alignItems: 'center',
            }}
            style={{ background: colors.black, cornerRadius: radii.full }}
          >
            <Text font={fonts.notoMedium} fontSize={typography.meta} color={colors.white}>
              Retry
            </Text>
          </PressableView>
        </View>
      ) : showEmptyPrompt ? (
        <View
          layout={{
            flex: 1,
            justifyContent: 'center',
            alignItems: 'center',
            paddingHorizontal: spacing.xl,
            paddingBottom: keyboardInset,
          }}
        >
          <Text
            font={fonts.notoRegular}
            fontSize={typography.body}
            color={colors.inkMuted}
            textAlign="center"
          >
            {trimmed.length === 0
              ? 'Type a topic, headline, or source to search news.'
              : `Type at least ${APP_CONSTANTS.SEARCH_MIN_QUERY_LENGTH} characters to search…`}
          </Text>
        </View>
      ) : showNoResults ? (
        <View
          layout={{
            flex: 1,
            justifyContent: 'center',
            alignItems: 'center',
            paddingHorizontal: spacing.xl,
            paddingBottom: keyboardInset,
          }}
        >
          <Text
            font={fonts.notoSemiBold}
            fontSize={typography.body}
            color={colors.black}
            textAlign="center"
          >
            No articles found
          </Text>
          <Text
            font={fonts.notoRegular}
            fontSize={typography.meta}
            color={colors.inkMuted}
            textAlign="center"
            layout={{ marginTop: spacing.xs }}
          >
            {`No matches for "${debouncedQuery}". Try a different keyword.`}
          </Text>
        </View>
      ) : (
        <List
          dataSource={dataSource}
          renderers={renderers}
          estimatedItemSize={248}
          contentPadding={{
            left: spacing.md,
            right: spacing.md,
            bottom: Math.max(insets.bottom, keyboardInset) + spacing.xl,
          }}
          layout={{ flex: 1 }}
        />
      )}
    </View>
  )
}
