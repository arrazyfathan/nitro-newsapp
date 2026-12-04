import { useNavigation, type StackNavigationProp } from 'nitro-ui-navigation'
import { Text, View, useSafeAreaInsets } from 'nitro-ui-renderer'
import type { RootStackParamList } from '../../../app/navigation/routes'
import { PressableView, colors, fonts, spacing, typography } from '../../../core/ui'

/** Placeholder replaced with full Pluto-style Network/Logs/Metrics inspector in Issue #9. */
export function DevInspectorScreen() {
  const insets = useSafeAreaInsets()
  const navigation = useNavigation<StackNavigationProp<RootStackParamList, 'DevInspector'>>()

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
          Close
        </Text>
      </PressableView>
      <Text
        font={fonts.playfairExtraBold}
        fontSize={typography.appBarTitle}
        color={colors.black}
      >
        Dev Inspector
      </Text>
      <Text
        font={fonts.notoRegular}
        fontSize={typography.body}
        color={colors.inkMuted}
        layout={{ marginTop: spacing.sm }}
      >
        Full Pluto-style HTTP, logs & metrics inspector will be implemented in Issue #9.
      </Text>
    </View>
  )
}
