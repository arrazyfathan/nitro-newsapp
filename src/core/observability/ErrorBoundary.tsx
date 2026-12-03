import { Component, type ErrorInfo, type ReactNode } from 'react'
import { Text, View } from 'nitro-ui-renderer'
import { isDevEnvironment } from '../config/env'
import { PressableView } from '../ui/components/PressableView'
import { fonts } from '../ui/fonts'
import { colors, radii, spacing, typography } from '../ui/theme'
import type { ScopedLogger } from './Logger'
import type { Telemetry } from './Telemetry'

export type ErrorBoundaryProps = {
  children: ReactNode
  logger?: ScopedLogger
  telemetry?: Telemetry
  onReset?: () => void
}

type ErrorBoundaryState = {
  error: Error | null
}

/**
 * Top-level React ErrorBoundary rendered natively with NitroUI.
 * Logs and reports render exceptions to Telemetry while giving users a clean recovery path.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  override state: ErrorBoundaryState = {
    error: null,
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error }
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    const context = {
      componentStack: info.componentStack ?? undefined,
    }
    this.props.logger?.error(`Unhandled UI error: ${error.message}`, context)
    this.props.telemetry?.captureException(error, context)
  }

  private handleReset = (): void => {
    this.setState({ error: null })
    this.props.onReset?.()
  }

  override render(): ReactNode {
    const { error } = this.state
    if (error === null) {
      return this.props.children
    }

    const showDetails = isDevEnvironment()

    return (
      <View
        layout={{
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
          paddingHorizontal: spacing.xl,
        }}
        style={{ background: colors.surface }}
      >
        <Text
          font={fonts.playfairExtraBold}
          fontSize={typography.appBarTitle}
          color={colors.black}
          textAlign="center"
        >
          Something went wrong
        </Text>

        <Text
          font={fonts.notoRegular}
          fontSize={typography.body}
          color={colors.inkMuted}
          textAlign="center"
          layout={{ marginTop: spacing.sm }}
        >
          An unexpected error occurred while rendering this screen.
        </Text>

        {showDetails ? (
          <View
            layout={{
              marginTop: spacing.md,
              padding: spacing.sm,
              width: '100%',
            }}
            style={{
              background: colors.surfaceSubtle,
              cornerRadius: radii.sm,
            }}
          >
            <Text
              font={fonts.notoMedium}
              fontSize={typography.meta}
              color={colors.statusError}
              numberOfLines={6}
              ellipsizeMode="tail"
            >
              {`${error.name}: ${error.message}`}
            </Text>
          </View>
        ) : null}

        <PressableView
          onPress={this.handleReset}
          layout={{
            marginTop: spacing.lg,
            paddingHorizontal: spacing.xl,
            paddingVertical: spacing.sm,
            minWidth: 150,
            alignItems: 'center',
          }}
          style={{
            background: colors.black,
            cornerRadius: radii.full,
          }}
        >
          <Text
            font={fonts.notoMedium}
            fontSize={typography.body}
            color={colors.white}
          >
            Reload
          </Text>
        </PressableView>
      </View>
    )
  }
}
