import { useNavigation, type StackNavigationProp } from 'nitro-ui-navigation'
import { Text, View, useSafeAreaInsets } from 'nitro-ui-renderer'
import type { RootStackParamList } from '../../../app/navigation/routes'
import { PressableView, SourceBadge, colors, fonts, spacing, typography } from '../../../core/ui'
import { NativeWebView } from './components/NativeWebView'

type ArticleDetailProps = {
  route: { params: RootStackParamList['ArticleDetail'] }
}

/** Minimal reader preview wired to NativeWebView; full FAB/toast/elevation polished in Issue #9. */
export function ArticleDetailScreen({ route }: ArticleDetailProps) {
  const insets = useSafeAreaInsets()
  const navigation = useNavigation<StackNavigationProp<RootStackParamList, 'ArticleDetail'>>()
  const { article } = route.params

  return (
    <View layout={{ flex: 1 }} style={{ background: colors.surface }}>
      <View
        layout={{
          paddingTop: insets.top + spacing.xs,
          paddingBottom: spacing.xs,
          paddingHorizontal: spacing.md,
          flexDirection: 'row',
          alignItems: 'center',
        }}
        style={{ background: colors.surface }}
      >
        <PressableView
          onPress={() => navigation.goBack()}
          layout={{ paddingRight: spacing.sm, paddingVertical: spacing.xs }}
        >
          <Text font={fonts.notoSemiBold} fontSize={typography.body} color={colors.black}>
            ←
          </Text>
        </PressableView>
        <SourceBadge
          sourceName={article.source.name}
          publishedAt={article.publishedAt}
          layout={{ flex: 1 }}
        />
      </View>

      <NativeWebView url={article.url} layout={{ flex: 1 }} />
    </View>
  )
}
