import { useMemo, useRef, type ReactNode } from 'react'
import {
  AnimationCurve,
  GestureRecognizerState,
  LongPressGestureRecognizer,
  TapGestureRecognizer,
  View,
  type ViewProps,
  type ViewRef,
} from 'nitro-ui-renderer'

export type PressableViewProps = {
  children?: ReactNode
  onPress?: () => void
  onLongPress?: () => void
  disabled?: boolean
  /** Scale applied briefly on tap feedback. Set to 1 to disable. Defaults to 0.97. */
  pressScale?: number
  layout?: ViewProps['layout']
  style?: ViewProps['style']
  viewRef?: React.Ref<ViewRef>
}

export function PressableView({
  children,
  onPress,
  onLongPress,
  disabled = false,
  pressScale = 0.97,
  layout,
  style,
  viewRef,
}: PressableViewProps) {
  const onPressRef = useRef(onPress)
  const onLongPressRef = useRef(onLongPress)
  const disabledRef = useRef(disabled)
  const pressScaleRef = useRef(pressScale)

  onPressRef.current = onPress
  onLongPressRef.current = onLongPress
  disabledRef.current = disabled
  pressScaleRef.current = pressScale

  const hasTap = onPress !== undefined
  const hasLongPress = onLongPress !== undefined

  const gestureRecognizers = useMemo(() => {
    const recognizers: Array<TapGestureRecognizer | LongPressGestureRecognizer> = []

    if (hasTap) {
      const tap = new TapGestureRecognizer()
      tap.onTap = (_recognizer, view) => {
        if (disabledRef.current) return
        const scale = pressScaleRef.current
        if (scale < 1) {
          const shrink = view.animate(0.08, AnimationCurve.EaseOut, () => {
            view.setScale(scale, scale, 1)
          })
          shrink.startAnimation()
          setTimeout(() => {
            const restore = view.animateSpring(0.24, 0.78, () => {
              view.setScale(1, 1, 1)
            })
            restore.startAnimation()
          }, 80)
        }
        onPressRef.current?.()
      }
      recognizers.push(tap)
    }

    if (hasLongPress) {
      const longPress = new LongPressGestureRecognizer()
      longPress.minimumPressDuration = 0.5
      longPress.onLongPress = ({ state }) => {
        if (disabledRef.current) return
        if (state === GestureRecognizerState.Began) {
          onLongPressRef.current?.()
        }
      }
      recognizers.push(longPress)
    }

    return recognizers
  }, [hasTap, hasLongPress])

  return (
    <View
      ref={viewRef}
      layout={layout}
      style={style}
      isUserInteractionEnabled={!disabled}
      gestureRecognizers={gestureRecognizers.length > 0 ? gestureRecognizers : undefined}
    >
      {children}
    </View>
  )
}
