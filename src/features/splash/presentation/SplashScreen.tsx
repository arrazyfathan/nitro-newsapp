import { useEffect, useMemo } from 'react'
import { Image, Text, View } from 'nitro-ui-renderer'
import { APP_CONSTANTS } from '../../../core/config/constants'
import { colors, fonts, images, spacing, typography } from '../../../core/ui'
import { getDayOfWeek } from '../../../core/utils'

export type SplashScreenProps = {
  onFinish: () => void
}

/**
 * 1:1 port of MainActivity / activity_main.xml:
 * App logo (100x100) + current weekday in Playfair Display ExtraBold 28pt
 * + "News" subtitle in Noto Sans Display Regular 11pt, transitioning to HomeTabs after 500ms.
 */
export function SplashScreen({ onFinish }: SplashScreenProps) {
  const dayOfWeek = useMemo(() => getDayOfWeek(), [])

  useEffect(() => {
    const timer = setTimeout(() => {
      onFinish()
    }, APP_CONSTANTS.SPLASH_DELAY_MS)
    return () => clearTimeout(timer)
  }, [onFinish])

  return (
    <View
      layout={{
        flex: 1,
        alignItems: 'center',
      }}
      style={{ background: colors.surface }}
    >
      <View layout={{ flex: 0.39 }} />

      <Image
        image={images.appLogo}
        resizeMode="contain"
        layout={{ width: 100, height: 100 }}
      />

      <Text
        font={fonts.playfairExtraBold}
        fontSize={typography.splashDay}
        color={colors.black}
        layout={{ marginTop: spacing.xs }}
      >
        {dayOfWeek}
      </Text>

      <Text
        font={fonts.notoRegular}
        fontSize={typography.caption}
        color={colors.inkMuted}
        layout={{ marginTop: spacing.xs }}
      >
        News
      </Text>

      <View layout={{ flex: 0.61 }} />
    </View>
  )
}
