import { useEffect, useRef } from 'react'
import { AnimationCurve, View, type ViewRef } from 'nitro-ui-renderer'
import { colors } from '../theme'

export type ProgressBarProps = {
  visible: boolean
  /**
   * Optional deterministic progress value between 0 and 1.
   * When omitted, renders a smooth indeterminate sliding black indicator.
   */
  progress?: number
  height?: number
}

/**
 * 1:1 port of Material LinearProgressIndicator (deterministic or indeterminate black bar)
 * used on SearchScreen and ArticleDetailScreen.
 */
export function ProgressBar({ visible, progress, height = 4 }: ProgressBarProps) {
  const trackRef = useRef<ViewRef>(null)
  const barRef = useRef<ViewRef>(null)
  const isDeterminate = progress !== undefined

  useEffect(() => {
    if (!visible || isDeterminate) return

    let toRight = true
    const step = () => {
      const track = trackRef.current
      const bar = barRef.current
      if (!track || !bar) return
      const trackWidth = track.getFrame().width || 320
      const barWidth = Math.max(80, trackWidth * 0.35)
      const targetX = toRight ? trackWidth - barWidth : 0
      toRight = !toRight
      const animator = bar.animate(0.65, AnimationCurve.EaseInOut, () => {
        bar.setTranslation(targetX, 0, 0)
      })
      animator.startAnimation()
    }

    const startTimer = setTimeout(step, 40)
    const interval = setInterval(step, 700)
    return () => {
      clearTimeout(startTimer)
      clearInterval(interval)
    }
  }, [isDeterminate, visible])

  if (!visible) {
    return <View layout={{ height }} style={{ background: colors.transparent }} />
  }

  if (isDeterminate) {
    const clampedPercent = Math.min(100, Math.max(6, Math.round(progress * 100)))
    return (
      <View
        layout={{ height, overflow: 'hidden', width: '100%' }}
        style={{ background: colors.surfaceSubtle }}
      >
        <View
          layout={{ width: `${clampedPercent}%`, height }}
          style={{ background: colors.black }}
        />
      </View>
    )
  }

  return (
    <View
      ref={trackRef}
      layout={{ height, overflow: 'hidden', width: '100%' }}
      style={{ background: colors.surfaceSubtle }}
    >
      <View
        ref={barRef}
        layout={{ width: '35%', height }}
        style={{ background: colors.black }}
      />
    </View>
  )
}
