import { Image, Text, View } from 'nitro-ui-renderer'
import { stripHtmlEntities } from '../../utils/html'
import { sanitizeDisplayText } from '../../utils/text'
import { fonts } from '../fonts'
import { getRemoteImageLoader } from '../imageLoaderCache'
import { colors, spacing, typography } from '../theme'
import { PressableView } from './PressableView'
import { SourceBadge } from './SourceBadge'

export type ArticlePreviewItem = {
  id: string
  title: string
  description: string
  sourceName: string
  publishedAt: string
  urlToImage: string
}

export type ArticlePreviewRowProps = {
  article: ArticlePreviewItem
  onPress: () => void
  showDivider?: boolean
}

/**
 * 1:1 port of item_article_preview.xml shared by TopHeadlines and Search lists.
 * Designed for cheap synchronous binding in recycled native List cells.
 */
export function ArticlePreviewRow({
  article,
  onPress,
  showDivider = true,
}: ArticlePreviewRowProps) {
  const imageLoader = getRemoteImageLoader(article.urlToImage)
  const title = sanitizeDisplayText(article.title, 'Untitled Article')
  const description = stripHtmlEntities(article.description)

  return (
    <PressableView
      onPress={onPress}
      pressScale={0.985}
      layout={{ paddingTop: spacing.md }}
      style={{ background: colors.surface }}
    >
      <View layout={{ flexDirection: 'row', alignItems: 'flex-start' }}>
        <Image
          image={imageLoader}
          recyclingKey={article.urlToImage || article.id}
          resizeMode="cover"
          layout={{ width: 160, height: 160 }}
          style={{ background: colors.surfaceSubtle }}
        />

        <View layout={{ flex: 1, marginLeft: spacing.xs }}>
          <Text
            font={fonts.playfairBold}
            fontSize={typography.articleTitle}
            color={colors.black}
            numberOfLines={3}
            ellipsizeMode="tail"
          >
            {title}
          </Text>

          {description.length > 0 ? (
            <Text
              font={fonts.notoRegular}
              fontSize={typography.body}
              color={colors.inkBody}
              textAlign="justify"
              numberOfLines={5}
              ellipsizeMode="tail"
              layout={{ marginTop: spacing.xs }}
            >
              {description}
            </Text>
          ) : null}
        </View>
      </View>

      <SourceBadge
        sourceName={article.sourceName}
        publishedAt={article.publishedAt}
        layout={{ marginTop: spacing.md }}
      />

      {showDivider ? (
        <View
          layout={{ height: 1, marginTop: spacing.md }}
          style={{ background: colors.divider }}
        />
      ) : null}
    </PressableView>
  )
}
