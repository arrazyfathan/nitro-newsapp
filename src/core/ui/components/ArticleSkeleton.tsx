import { useEffect, useRef } from 'react'
import { AnimationCurve, View, type ViewRef } from 'nitro-ui-renderer'
import { colors, radii, spacing } from '../theme'

/**
 * 1:1 port of item_loader.xml shimmer placeholder for initial Top Headlines load.
 * Animates native view opacity smoothly on UIKit/Android without JS per-frame loops.
 */
export function ArticleSkeleton() {
  const containerRef = useRef<ViewRef>(null)

  useEffect(() => {
    let dimmed = false
    const pulse = () => {
      const view = containerRef.current
      if (!view) return
      dimmed = !dimmed
      const animator = view.animate(0.75, AnimationCurve.EaseInOut, () => {
        view.opacity = dimmed ? 0.42 : 1
      })
      animator.startAnimation()
    }

    pulse()
    const timer = setInterval(pulse, 850)
    return () => clearInterval(timer)
  }, [])

  return (
    <View ref={containerRef} layout={{ paddingTop: spacing.md }}>
      <View layout={{ flexDirection: 'row', alignItems: 'flex-start' }}>
        <View
          layout={{ width: 160, height: 160 }}
          style={{ background: colors.shimmerBase, cornerRadius: 16, cornerCurve: 'continuous' }}
        />

        <View layout={{ flex: 1, marginLeft: spacing.xs }}>
          <View
            layout={{ height: 20, width: '100%' }}
            style={{ background: colors.shimmerBase, cornerRadius: 4 }}
          />
          <View
            layout={{ height: 20, width: 120, marginTop: spacing.xs }}
            style={{ background: colors.shimmerBase, cornerRadius: 4 }}
          />
          <View
            layout={{ height: 18, width: '100%', marginTop: spacing.md }}
            style={{ background: colors.shimmerBase, cornerRadius: 4 }}
          />
          <View
            layout={{ height: 18, width: '100%', marginTop: spacing.xs }}
            style={{ background: colors.shimmerBase, cornerRadius: 4 }}
          />
          <View
            layout={{ height: 18, width: '85%', marginTop: spacing.xs }}
            style={{ background: colors.shimmerBase, cornerRadius: 4 }}
          />
        </View>
      </View>

      <View
        layout={{
          flexDirection: 'row',
          alignItems: 'center',
          marginTop: spacing.md,
        }}
      >
        <View
          layout={{ width: 40, height: 40 }}
          style={{ background: colors.shimmerBase, cornerRadius: radii.sm }}
        />
        <View layout={{ marginLeft: spacing.xs }}>
          <View
            layout={{ width: 120, height: 16 }}
            style={{ background: colors.shimmerBase, cornerRadius: 4 }}
          />
          <View
            layout={{ width: 80, height: 14, marginTop: 6 }}
            style={{ background: colors.shimmerBase, cornerRadius: 4 }}
          />
        </View>
      </View>

      <View
        layout={{ height: 1, marginTop: spacing.md }}
        style={{ background: colors.divider }}
      />
    </View>
  )
}
