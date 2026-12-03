import { Text, View, type ViewProps } from 'nitro-ui-renderer'
import { dateTimeAgo } from '../../utils/date'
import { getFirstLetterSource, sanitizeDisplayText } from '../../utils/text'
import { fonts } from '../fonts'
import { colors, radii, spacing, typography } from '../theme'

export type SourceBadgeProps = {
  sourceName: string
  publishedAt: string
  layout?: ViewProps['layout']
}

/**
 * 1:1 port of the 40x40 #191616 initial badge + source name + relative timestamp
 * used in both item_article_preview.xml and activity_detail_article.xml.
 */
export function SourceBadge({ sourceName, publishedAt, layout }: SourceBadgeProps) {
  const displaySource = sanitizeDisplayText(sourceName, 'Unknown Source')
  const initial = getFirstLetterSource(displaySource)
  const relativeTime = dateTimeAgo(publishedAt)

  return (
    <View
      layout={{
        flexDirection: 'row',
        alignItems: 'center',
        ...layout,
      }}
    >
      <View
        layout={{
          width: 40,
          height: 40,
          justifyContent: 'center',
          alignItems: 'center',
        }}
        style={{
          background: colors.badgeBg,
          cornerRadius: radii.sm,
        }}
      >
        <Text
          font={fonts.notoSemiBold}
          fontSize={typography.sourceInitial}
          color={colors.white}
        >
          {initial}
        </Text>
      </View>

      <View
        layout={{
          flex: 1,
          marginLeft: spacing.xs,
          justifyContent: 'center',
        }}
      >
        <Text
          font={fonts.notoBold}
          fontSize={typography.sourceName}
          color={colors.inkPrimary}
          numberOfLines={1}
          ellipsizeMode="tail"
        >
          {displaySource}
        </Text>
        {relativeTime.length > 0 ? (
          <Text
            font={fonts.notoRegular}
            fontSize={typography.meta}
            color={colors.inkMuted}
            numberOfLines={1}
            ellipsizeMode="tail"
            layout={{ marginTop: 2 }}
          >
            {relativeTime}
          </Text>
        ) : null}
      </View>
    </View>
  )
}
