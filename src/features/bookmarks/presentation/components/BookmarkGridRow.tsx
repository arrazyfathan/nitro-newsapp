import { Image, Text, View, type ImageProps, type ViewProps } from 'nitro-ui-renderer'
import type { ImageLoader } from 'nitro-ui-renderer/hybrids'
import { PressableView, colors, fonts, icons, radii, shadows, spacing, typography } from '../../../../core/ui'
import type { Article } from '../../../home/domain/model/Article'

export type PreparedBookmarkItem = {
  readonly article: Article
  readonly id: string
  readonly title: string
  readonly sourceName: string
  readonly imageLoader: ImageLoader
  readonly recyclingKey: string
}

export type BookmarkGridRowProps = {
  left: PreparedBookmarkItem
  right?: PreparedBookmarkItem
  onPress: (article: Article) => void
  onRemove: (articleId: string) => void
}

const ROW_LAYOUT: NonNullable<ViewProps['layout']> = {
  flexDirection: 'row',
  alignItems: 'stretch',
  paddingTop: spacing.xs,
  paddingBottom: spacing.xs,
}

const COLUMN_SPACER_LAYOUT: NonNullable<ViewProps['layout']> = {
  width: spacing.sm,
}

const EMPTY_SLOT_LAYOUT: NonNullable<ViewProps['layout']> = {
  flex: 1,
}

const CARD_LAYOUT: NonNullable<ViewProps['layout']> = {
  flex: 1,
  padding: spacing.sm,
}

const CARD_STYLE: NonNullable<ViewProps['style']> = {
  background: colors.white,
  cornerRadius: radii.lg,
  cornerCurve: 'continuous',
  boxShadow: shadows.card,
}

const IMAGE_LAYOUT: NonNullable<ViewProps['layout']> = {
  width: '100%',
  height: 120,
  overflow: 'hidden',
}

const IMAGE_STYLE: NonNullable<ImageProps['style']> = {
  background: colors.surfaceSubtle,
  cornerRadius: radii.md,
  cornerCurve: 'continuous',
}

const TITLE_LAYOUT: NonNullable<ViewProps['layout']> = {
  marginTop: spacing.sm,
}

const FOOTER_LAYOUT: NonNullable<ViewProps['layout']> = {
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'space-between',
  marginTop: spacing.xxs,
}

const SOURCE_LAYOUT: NonNullable<ViewProps['layout']> = {
  flex: 1,
  marginRight: spacing.xxs,
}

const DELETE_BUTTON_LAYOUT: NonNullable<ViewProps['layout']> = {
  width: 28,
  height: 28,
  justifyContent: 'center',
  alignItems: 'center',
}

const DELETE_BUTTON_STYLE: NonNullable<ViewProps['style']> = {
  background: colors.surfaceSubtle,
  cornerRadius: radii.full,
}

const DELETE_ICON_LAYOUT: NonNullable<ViewProps['layout']> = {
  width: 14,
  height: 14,
}

const DELETE_ICON_STYLE: NonNullable<ImageProps['style']> = {
  tintColor: colors.inkMuted,
}

function GridBookmarkCard({
  item,
  onPress,
  onRemove,
}: {
  item: PreparedBookmarkItem
  onPress: (article: Article) => void
  onRemove: (articleId: string) => void
}) {
  return (
    <PressableView
      onPress={() => onPress(item.article)}
      pressScale={0.97}
      layout={CARD_LAYOUT}
      style={CARD_STYLE}
    >
      <Image
        image={item.imageLoader}
        recyclingKey={item.recyclingKey}
        resizeMode="cover"
        layout={IMAGE_LAYOUT}
        style={IMAGE_STYLE}
      />

      <Text
        font={fonts.playfairMedium}
        fontSize={typography.bookmarkTitle}
        color={colors.black}
        numberOfLines={2}
        ellipsizeMode="tail"
        layout={TITLE_LAYOUT}
      >
        {item.title}
      </Text>

      <View layout={FOOTER_LAYOUT}>
        <Text
          font={fonts.notoRegular}
          fontSize={typography.micro}
          color={colors.inkMuted}
          numberOfLines={1}
          ellipsizeMode="tail"
          layout={SOURCE_LAYOUT}
        >
          {item.sourceName}
        </Text>

        <PressableView
          onPress={() => onRemove(item.id)}
          pressScale={0.9}
          layout={DELETE_BUTTON_LAYOUT}
          style={DELETE_BUTTON_STYLE}
        >
          <Image
            image={icons.deleteIcon}
            resizeMode="contain"
            layout={DELETE_ICON_LAYOUT}
            style={DELETE_ICON_STYLE}
          />
        </PressableView>
      </View>
    </PressableView>
  )
}

/**
 * 1:1 port of item_bookmark_grid.xml rendered as a 2-column paired row
 * for NitroUI's native recycled List.
 */
export function BookmarkGridRow({ left, right, onPress, onRemove }: BookmarkGridRowProps) {
  return (
    <View layout={ROW_LAYOUT}>
      <GridBookmarkCard item={left} onPress={onPress} onRemove={onRemove} />
      <View layout={COLUMN_SPACER_LAYOUT} />
      {right ? (
        <GridBookmarkCard item={right} onPress={onPress} onRemove={onRemove} />
      ) : (
        <View layout={EMPTY_SLOT_LAYOUT} />
      )}
    </View>
  )
}
