import { useNavigation, type StackNavigationProp } from 'nitro-ui-navigation'
import { Text, View, useSafeAreaInsets } from 'nitro-ui-renderer'
import type { RootStackParamList } from '../../../app/navigation/routes'
import { PressableView, colors, fonts, spacing, typography } from '../../../core/ui'

/** Placeholder replaced with full debounced Search UI in Issue #8. */
export function SearchScreen() {
  const insets = useSafeAreaInsets()
  const navigation = useNavigation<StackNavigationProp<RootStackParamList, 'Search'>>()

  return (
    <View
      layout={{
        flex: 1,
        paddingTop: insets.top + spacing.md,
        paddingHorizontal: spacing.md,
      }}
      style={{ background: colors.surface }}
    >
      <PressableView onPress={() => navigation.goBack()} layout={{ marginBottom: spacing.md }}>
        <Text font={fonts.notoSemiBold} fontSize={typography.body} color={colors.black}>
          ← Back
        </Text>
      </PressableView>
      <Text
        font={fonts.playfairExtraBold}
        fontSize={typography.appBarTitle}
        color={colors.black}
      >
        Search News
      </Text>
      <Text
        font={fonts.notoRegular}
        fontSize={typography.body}
        color={colors.inkMuted}
        layout={{ marginTop: spacing.sm }}
      >
        Debounced search screen will be implemented in Issue #8.
      </Text>
    </View>
  )
}
