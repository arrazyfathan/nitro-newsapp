import { Text, View, type ViewProps } from 'nitro-ui-renderer'
import { dateTimeAgo } from '../../utils/date'
import { getFirstLetterSource, sanitizeDisplayText } from '../../utils/text'
import { fonts } from '../fonts'
import { colors, radii, spacing, typography } from '../theme'

export type SourceBadgeProps = {
  sourceName: string
  publishedAt: string
  /** Precomputed single-character badge initial to avoid work during list cell binding. */
  sourceInitial?: string
  /** Precomputed relative time string to avoid Date.parse during list cell binding. */
  relativeTime?: string
  /** Skip sanitizeDisplayText when sourceName is already normalized. */
  isPreformatted?: boolean
  layout?: ViewProps['layout']
}

const ROW_BASE_LAYOUT: NonNullable<ViewProps['layout']> = {
  flexDirection: 'row',
  alignItems: 'center',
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

const TEXT_COLUMN_LAYOUT: NonNullable<ViewProps['layout']> = {
  flex: 1,
  marginLeft: spacing.xs,
  justifyContent: 'center',
}

const TIMESTAMP_LAYOUT: NonNullable<ViewProps['layout']> = {
  marginTop: 2,
}

/**
 * 1:1 port of the 40x40 #191616 initial badge + source name + relative timestamp
 * used in both item_article_preview.xml and activity_detail_article.xml.
 */
export function SourceBadge({
  sourceName,
  publishedAt,
  sourceInitial,
  relativeTime,
  isPreformatted = false,
  layout,
}: SourceBadgeProps) {
  const displaySource = isPreformatted
    ? sourceName
    : sanitizeDisplayText(sourceName, 'Unknown Source')
  const initial = sourceInitial ?? getFirstLetterSource(displaySource)
  const displayTime = relativeTime ?? dateTimeAgo(publishedAt)

  const containerLayout =
    layout === undefined
      ? ROW_BASE_LAYOUT
      : layout.flexDirection === 'row'
        ? layout
        : { ...ROW_BASE_LAYOUT, ...layout }

  return (
    <View layout={containerLayout}>
      <View layout={BADGE_BOX_LAYOUT} style={BADGE_BOX_STYLE}>
        <Text
          font={fonts.notoSemiBold}
          fontSize={typography.sourceInitial}
          color={colors.white}
        >
          {initial}
        </Text>
      </View>

      <View layout={TEXT_COLUMN_LAYOUT}>
        <Text
          font={fonts.notoBold}
          fontSize={typography.sourceName}
          color={colors.inkPrimary}
          numberOfLines={1}
          ellipsizeMode="tail"
        >
          {displaySource}
        </Text>
        {displayTime.length > 0 ? (
          <Text
            font={fonts.notoRegular}
            fontSize={typography.meta}
            color={colors.inkMuted}
            numberOfLines={1}
            ellipsizeMode="tail"
            layout={TIMESTAMP_LAYOUT}
          >
            {displayTime}
          </Text>
        ) : null}
      </View>
    </View>
  )
}
