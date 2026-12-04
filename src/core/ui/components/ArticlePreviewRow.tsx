import { useMemo, useRef } from 'react'
import {
  AnimationCurve,
  Image,
  TapGestureRecognizer,
  Text,
  View,
  type ImageProps,
  type ViewProps,
} from 'nitro-ui-renderer'
import type { ImageLoader } from 'nitro-ui-renderer/hybrids'
import { dateTimeAgo } from '../../utils/date'
import { stripHtmlEntities } from '../../utils/html'
import { getFirstLetterSource, sanitizeDisplayText } from '../../utils/text'
import { fonts } from '../fonts'
import { getRemoteImageLoader } from '../imageLoaderCache'
import { colors, radii, spacing, typography } from '../theme'

export type ArticlePreviewItem = {
  id: string
  title: string
  description: string
  sourceName: string
  publishedAt: string
  urlToImage: string
}

/**
 * Precomputed display payload for recycled native List cells so binding on the
 * UI thread performs zero regex, HTML entity decoding, Date.parse, or ImageLoader allocations.
 */
export type PreparedArticlePreview = {
  readonly id: string
  readonly title: string
  readonly description: string
  readonly sourceName: string
  readonly sourceInitial: string
  readonly relativeTime: string
  readonly publishedAt: string
  readonly imageLoader: ImageLoader
  readonly recyclingKey: string
  readonly prepared: true
}

export function prepareArticlePreview(
  article: ArticlePreviewItem,
  nowMs?: number,
): PreparedArticlePreview {
  const sourceName = sanitizeDisplayText(article.sourceName, 'Unknown Source')
  return {
    id: article.id,
    title: sanitizeDisplayText(article.title, 'Untitled Article'),
    description: stripHtmlEntities(article.description),
    sourceName,
    sourceInitial: getFirstLetterSource(sourceName),
    relativeTime: dateTimeAgo(article.publishedAt, nowMs),
    publishedAt: article.publishedAt,
    imageLoader: getRemoteImageLoader(article.urlToImage),
    recyclingKey: article.urlToImage || article.id,
    prepared: true,
  }
}

export type ArticlePreviewRowProps<TPayload = undefined> = {
  article: PreparedArticlePreview | ArticlePreviewItem
  onPress?: () => void
  payload?: TPayload
  onPressPayload?: (payload: TPayload) => void
  showDivider?: boolean
}

const CONTAINER_LAYOUT: NonNullable<ViewProps['layout']> = {
  paddingTop: spacing.md,
}

const CONTAINER_STYLE: NonNullable<ViewProps['style']> = {
  background: colors.surface,
}

const BODY_ROW_LAYOUT: NonNullable<ViewProps['layout']> = {
  flexDirection: 'row',
  alignItems: 'flex-start',
}

const THUMBNAIL_LAYOUT: NonNullable<ViewProps['layout']> = {
  width: 160,
  height: 160,
  flexShrink: 0,
  overflow: 'hidden',
}

const THUMBNAIL_STYLE: NonNullable<ImageProps['style']> = {
  background: colors.surfaceSubtle,
  cornerRadius: 16,
  cornerCurve: 'continuous',
}

const TEXT_COLUMN_LAYOUT: NonNullable<ViewProps['layout']> = {
  flex: 1,
  marginLeft: spacing.xs,
}

const DESCRIPTION_LAYOUT: NonNullable<ViewProps['layout']> = {
  marginTop: spacing.xs,
}

const BADGE_ROW_LAYOUT: NonNullable<ViewProps['layout']> = {
  flexDirection: 'row',
  alignItems: 'center',
  marginTop: spacing.md,
}

const BADGE_BOX_LAYOUT: NonNullable<ViewProps['layout']> = {
  width: 40,
  height: 40,
  justifyContent: 'center',
  alignItems: 'center',
}

const BADGE_BOX_STYLE: NonNullable<ViewProps['style']> = {
  background: colors.badgeBg,
  cornerRadius: radii.sm,
}

const BADGE_TEXT_COL_LAYOUT: NonNullable<ViewProps['layout']> = {
  flex: 1,
  marginLeft: spacing.xs,
  justifyContent: 'center',
}

const TIMESTAMP_LAYOUT: NonNullable<ViewProps['layout']> = {
  marginTop: 2,
}

const DIVIDER_LAYOUT: NonNullable<ViewProps['layout']> = {
  height: 1,
  marginTop: spacing.md,
}

const DIVIDER_STYLE: NonNullable<ViewProps['style']> = {
  background: colors.divider,
}

/**
 * 1:1 port of item_article_preview.xml shared by TopHeadlines and Search lists.
 * Flattened to a single React component with hoisted layout/style objects and a single
 * stable TapGestureRecognizer for sub-8ms synchronous binding in recycled native List cells.
 */
export function ArticlePreviewRow<TPayload = undefined>({
  article,
  onPress,
  payload,
  onPressPayload,
  showDivider = true,
}: ArticlePreviewRowProps<TPayload>) {
  const prepared = 'prepared' in article ? article : prepareArticlePreview(article)

  const pressStateRef = useRef({ onPress, payload, onPressPayload })
  pressStateRef.current.onPress = onPress
  pressStateRef.current.payload = payload
  pressStateRef.current.onPressPayload = onPressPayload

  const gestureRecognizers = useMemo(() => {
    const tap = new TapGestureRecognizer()
    tap.onTap = (_recognizer, view) => {
      const shrink = view.animate(0.08, AnimationCurve.EaseOut, () => {
        view.setScale(0.985, 0.985, 1)
      })
      shrink.startAnimation()
      setTimeout(() => {
        const restore = view.animateSpring(0.24, 0.78, () => {
          view.setScale(1, 1, 1)
        })
        restore.startAnimation()
      }, 80)

      const state = pressStateRef.current
      if (state.onPressPayload !== undefined && state.payload !== undefined) {
        state.onPressPayload(state.payload)
      } else {
        state.onPress?.()
      }
    }
    return [tap]
  }, [])

  return (
    <View
      layout={CONTAINER_LAYOUT}
      style={CONTAINER_STYLE}
      isUserInteractionEnabled
      gestureRecognizers={gestureRecognizers}
    >
      <View layout={BODY_ROW_LAYOUT}>
        <Image
          image={prepared.imageLoader}
          recyclingKey={prepared.recyclingKey}
          resizeMode="cover"
          layout={THUMBNAIL_LAYOUT}
          style={THUMBNAIL_STYLE}
        />

        <View layout={TEXT_COLUMN_LAYOUT}>
          <Text
            font={fonts.playfairBold}
            fontSize={typography.articleTitle}
            color={colors.black}
            numberOfLines={3}
            ellipsizeMode="tail"
          >
            {prepared.title}
          </Text>

          {prepared.description.length > 0 ? (
            <Text
              font={fonts.notoRegular}
              fontSize={typography.body}
              color={colors.inkBody}
              textAlign="justify"
              numberOfLines={5}
              ellipsizeMode="tail"
              layout={DESCRIPTION_LAYOUT}
            >
              {prepared.description}
            </Text>
          ) : null}
        </View>
      </View>

      <View layout={BADGE_ROW_LAYOUT}>
        <View layout={BADGE_BOX_LAYOUT} style={BADGE_BOX_STYLE}>
          <Text
            font={fonts.notoSemiBold}
            fontSize={typography.sourceInitial}
            color={colors.white}
          >
            {prepared.sourceInitial}
          </Text>
        </View>

        <View layout={BADGE_TEXT_COL_LAYOUT}>
          <Text
            font={fonts.notoBold}
            fontSize={typography.sourceName}
            color={colors.inkPrimary}
            numberOfLines={1}
            ellipsizeMode="tail"
          >
            {prepared.sourceName}
          </Text>
          {prepared.relativeTime.length > 0 ? (
            <Text
              font={fonts.notoRegular}
              fontSize={typography.meta}
              color={colors.inkMuted}
              numberOfLines={1}
              ellipsizeMode="tail"
              layout={TIMESTAMP_LAYOUT}
            >
              {prepared.relativeTime}
            </Text>
          ) : null}
        </View>
      </View>

      {showDivider ? <View layout={DIVIDER_LAYOUT} style={DIVIDER_STYLE} /> : null}
    </View>
  )
}
