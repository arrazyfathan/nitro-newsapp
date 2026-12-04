import { Text, View, useSafeAreaInsets } from 'nitro-ui-renderer'
import { colors, fonts, spacing, typography } from '../../../core/ui'

/** Placeholder replaced with full Grid/List Bookmarks UI in Issue #8. */
export function BookmarksScreen() {
  const insets = useSafeAreaInsets()
  return (
    <View
      layout={{
        flex: 1,
        paddingTop: insets.top + spacing.md,
        paddingHorizontal: spacing.md,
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
      <Text
        font={fonts.notoRegular}
        fontSize={typography.body}
        color={colors.inkMuted}
        layout={{ marginTop: spacing.md }}
      >
        Bookmarks Grid/List screen will be implemented in Issue #8.
      </Text>
    </View>
  )
}
