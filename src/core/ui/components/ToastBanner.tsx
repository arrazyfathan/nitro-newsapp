import { useEffect, useRef } from 'react'
import {
  AnimationCurve,
  Text,
  View,
  useSafeAreaInsets,
  type ViewRef,
} from 'nitro-ui-renderer'
import { fonts } from '../fonts'
import { colors, radii, shadows, spacing, typography } from '../theme'

export type ToastBannerProps = {
  message: string | null
  bottomOffset?: number
}

/**
 * 1:1 port of custom_toast_layout.xml for non-blocking editorial feedback
 * ("Article Bookmarked", "Press back again to exit", error toasts).
 */
export function ToastBanner({ message, bottomOffset = 24 }: ToastBannerProps) {
  const insets = useSafeAreaInsets()
  const toastRef = useRef<ViewRef>(null)

  useEffect(() => {
    const view = toastRef.current
    if (!view || message === null) return

    view.opacity = 0
    view.setTranslation(0, 12, 0)
    const animator = view.animate(0.2, AnimationCurve.EaseOut, () => {
      view.opacity = 1
      view.setTranslation(0, 0, 0)
    })
    animator.startAnimation()
  }, [message])

  if (message === null || message.trim().length === 0) {
    return null
  }

  return (
    <View
      isUserInteractionEnabled={false}
      layout={{
        position: 'absolute',
        left: spacing.lg,
        right: spacing.lg,
        bottom: insets.bottom + bottomOffset,
        alignItems: 'center',
      }}
    >
      <View
        ref={toastRef}
        layout={{
          paddingHorizontal: spacing.lg,
          paddingVertical: spacing.sm,
          maxWidth: '90%',
        }}
        style={{
          background: colors.toastBg,
          cornerRadius: radii.pill,
          boxShadow: shadows.floating,
        }}
      >
        <Text
          font={fonts.notoMedium}
          fontSize={typography.body}
          color={colors.white}
          textAlign="center"
          numberOfLines={2}
          ellipsizeMode="tail"
        >
          {message}
        </Text>
      </View>
    </View>
  )
}
