import { Image, Text, View, type ImageProps, type ViewProps } from 'nitro-ui-renderer'
import { PressableView, colors, fonts, icons, radii, shadows, spacing, typography } from '../../../../core/ui'
import type { Article } from '../../../home/domain/model/Article'
import type { PreparedBookmarkItem } from './BookmarkGridRow'

export type BookmarkLinearRowProps = {
  item: PreparedBookmarkItem
  onPress: (article: Article) => void
  onRemove: (articleId: string) => void
}

const WRAPPER_LAYOUT: NonNullable<ViewProps['layout']> = {
  paddingTop: spacing.xs,
  paddingBottom: spacing.xs,
}

const CARD_LAYOUT: NonNullable<ViewProps['layout']> = {
  flexDirection: 'row',
  alignItems: 'center',
  padding: spacing.sm,
}

const CARD_STYLE: NonNullable<ViewProps['style']> = {
  background: colors.white,
  cornerRadius: radii.lg,
  cornerCurve: 'continuous',
  boxShadow: shadows.card,
}

const THUMBNAIL_LAYOUT: NonNullable<ViewProps['layout']> = {
  width: 60,
  height: 60,
  flexShrink: 0,
  overflow: 'hidden',
}

const THUMBNAIL_STYLE: NonNullable<ImageProps['style']> = {
  background: colors.surfaceSubtle,
  cornerRadius: radii.md,
  cornerCurve: 'continuous',
}

const TEXT_COLUMN_LAYOUT: NonNullable<ViewProps['layout']> = {
  flex: 1,
  marginHorizontal: spacing.md,
  justifyContent: 'center',
}

const SOURCE_LAYOUT: NonNullable<ViewProps['layout']> = {
  marginTop: spacing.xxs,
}

const DELETE_BUTTON_LAYOUT: NonNullable<ViewProps['layout']> = {
  width: 34,
  height: 34,
  flexShrink: 0,
  justifyContent: 'center',
  alignItems: 'center',
}

const DELETE_BUTTON_STYLE: NonNullable<ViewProps['style']> = {
  background: colors.surfaceSubtle,
  cornerRadius: radii.full,
}

const DELETE_ICON_LAYOUT: NonNullable<ViewProps['layout']> = {
  width: 16,
  height: 16,
}

const DELETE_ICON_STYLE: NonNullable<ImageProps['style']> = {
  tintColor: colors.inkMuted,
}

/**
 * 1:1 port of item_bookmark_linear.xml with 60x60 rounded thumbnail,
 * 2-line Playfair title, source label, and quick unbookmark action.
 */
export function BookmarkLinearRow({ item, onPress, onRemove }: BookmarkLinearRowProps) {
  return (
    <View layout={WRAPPER_LAYOUT}>
      <PressableView
        onPress={() => onPress(item.article)}
        pressScale={0.98}
        layout={CARD_LAYOUT}
        style={CARD_STYLE}
      >
        <Image
          image={item.imageLoader}
          recyclingKey={item.recyclingKey}
          resizeMode="cover"
          layout={THUMBNAIL_LAYOUT}
          style={THUMBNAIL_STYLE}
        />

        <View layout={TEXT_COLUMN_LAYOUT}>
          <Text
            font={fonts.playfairMedium}
            fontSize={typography.bookmarkTitle}
            color={colors.black}
            numberOfLines={2}
            ellipsizeMode="tail"
          >
            {item.title}
          </Text>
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
        </View>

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
      </PressableView>
    </View>
  )
}
