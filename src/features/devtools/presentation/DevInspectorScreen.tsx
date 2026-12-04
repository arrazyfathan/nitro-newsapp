import { useCallback, useMemo, useState, useSyncExternalStore } from 'react'
import { useNavigation, type StackNavigationProp } from 'nitro-ui-navigation'
import {
  Image,
  ScrollView,
  ScrollViewContent,
  Text,
  View,
  useSafeAreaInsets,
} from 'nitro-ui-renderer'
import { useAppServices } from '../../../app/di'
import type { RootStackParamList } from '../../../app/navigation/routes'
import { isMockMode } from '../../../core/config/env'
import type { HttpTransactionEvent } from '../../../core/network'
import type { LogEntry, LogLevel } from '../../../core/observability'
import {
  PressableView,
  colors,
  fonts,
  getImageLoaderCacheSize,
  icons,
  radii,
  spacing,
  typography,
} from '../../../core/ui'
import { useBookmarksStore } from '../../bookmarks/presentation/store/useBookmarksStore'

type InspectorTab = 'network' | 'logs' | 'metrics'
type LogFilter = 'all' | LogLevel

const LOG_FILTERS: readonly LogFilter[] = ['all', 'debug', 'info', 'warn', 'error']

function formatClockTime(timestamp: number): string {
  const date = new Date(timestamp)
  const hh = String(date.getHours()).padStart(2, '0')
  const mm = String(date.getMinutes()).padStart(2, '0')
  const ss = String(date.getSeconds()).padStart(2, '0')
  return `${hh}:${mm}:${ss}`
}

function getStatusColor(tx: HttpTransactionEvent): number {
  if (tx.errorMessage || (tx.status !== undefined && tx.status >= 400)) {
    return colors.statusError
  }
  if (tx.source === 'mock') {
    return colors.statusInfo
  }
  return colors.statusSuccess
}

function getLogLevelColor(level: LogLevel): number {
  switch (level) {
    case 'error':
      return colors.statusError
    case 'warn':
      return colors.statusWarn
    case 'info':
      return colors.statusInfo
    case 'debug':
      return colors.inkMuted
  }
}

function MetricCard({ label, value }: { label: string; value: string }) {
  return (
    <View
      layout={{
        flex: 1,
        padding: spacing.sm,
      }}
      style={{
        background: colors.surfaceSubtle,
        cornerRadius: radii.md,
        cornerCurve: 'continuous',
      }}
    >
      <Text font={fonts.notoRegular} fontSize={typography.micro} color={colors.inkMuted}>
        {label}
      </Text>
      <Text
        font={fonts.notoBold}
        fontSize={typography.articleTitle}
        color={colors.black}
        layout={{ marginTop: spacing.xxs }}
      >
        {value}
      </Text>
    </View>
  )
}

function NetworkTransactionCard({
  tx,
  expanded,
  onToggle,
}: {
  tx: HttpTransactionEvent
  expanded: boolean
  onToggle: (id: string) => void
}) {
  const badgeColor = getStatusColor(tx)
  const statusLabel =
    tx.status !== undefined ? String(tx.status) : tx.errorMessage ? 'ERR' : '---'

  return (
    <PressableView
      onPress={() => onToggle(tx.id)}
      pressScale={0.99}
      layout={{
        padding: spacing.sm,
        marginBottom: spacing.xs,
      }}
      style={{
        background: colors.surfaceSubtle,
        cornerRadius: radii.md,
        cornerCurve: 'continuous',
      }}
    >
      <View layout={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View layout={{ flexDirection: 'row', alignItems: 'center' }}>
          <View
            layout={{
              paddingHorizontal: spacing.xs,
              paddingVertical: 2,
              marginRight: spacing.xs,
            }}
            style={{ background: badgeColor, cornerRadius: radii.sm }}
          >
            <Text font={fonts.notoBold} fontSize={typography.micro} color={colors.white}>
              {`${tx.method} ${statusLabel}`}
            </Text>
          </View>

          {tx.source === 'mock' ? (
            <View
              layout={{
                paddingHorizontal: 6,
                paddingVertical: 2,
                marginRight: spacing.xs,
              }}
              style={{ background: colors.black, cornerRadius: radii.sm }}
            >
              <Text font={fonts.notoMedium} fontSize={typography.micro} color={colors.white}>
                MOCK
              </Text>
            </View>
          ) : null}

          <Text font={fonts.notoSemiBold} fontSize={typography.meta} color={colors.inkPrimary}>
            {`${Math.round(tx.durationMs)} ms`}
          </Text>
        </View>

        <Text font={fonts.notoRegular} fontSize={typography.micro} color={colors.inkMuted}>
          {formatClockTime(tx.timestamp)}
        </Text>
      </View>

      <Text
        font={fonts.notoRegular}
        fontSize={typography.meta}
        color={colors.inkBody}
        numberOfLines={expanded ? 6 : 2}
        ellipsizeMode="tail"
        layout={{ marginTop: spacing.xs }}
      >
        {tx.url}
      </Text>

      {tx.errorMessage ? (
        <Text
          font={fonts.notoMedium}
          fontSize={typography.meta}
          color={colors.statusError}
          layout={{ marginTop: spacing.xxs }}
        >
          {tx.errorMessage}
        </Text>
      ) : null}

      {expanded && tx.responsePreview ? (
        <View
          layout={{
            marginTop: spacing.xs,
            padding: spacing.xs,
          }}
          style={{
            background: colors.white,
            cornerRadius: radii.sm,
          }}
        >
          <Text font={fonts.notoRegular} fontSize={typography.caption} color={colors.inkBody}>
            {tx.responsePreview}
          </Text>
        </View>
      ) : null}
    </PressableView>
  )
}

function LogEntryCard({ entry }: { entry: LogEntry }) {
  const levelColor = getLogLevelColor(entry.level)
  const metaText = entry.meta !== undefined ? JSON.stringify(entry.meta) : undefined

  return (
    <View
      layout={{
        padding: spacing.sm,
        marginBottom: spacing.xs,
      }}
      style={{
        background: colors.surfaceSubtle,
        cornerRadius: radii.md,
        cornerCurve: 'continuous',
      }}
    >
      <View layout={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View layout={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
          <View
            layout={{
              paddingHorizontal: 6,
              paddingVertical: 2,
              marginRight: spacing.xs,
            }}
            style={{ background: levelColor, cornerRadius: radii.sm }}
          >
            <Text font={fonts.notoBold} fontSize={typography.micro} color={colors.white}>
              {entry.level.toUpperCase()}
            </Text>
          </View>
          <Text
            font={fonts.notoSemiBold}
            fontSize={typography.meta}
            color={colors.inkPrimary}
            numberOfLines={1}
          >
            {entry.scope}
          </Text>
        </View>

        <Text font={fonts.notoRegular} fontSize={typography.micro} color={colors.inkMuted}>
          {formatClockTime(entry.timestamp)}
        </Text>
      </View>

      <Text
        font={fonts.notoRegular}
        fontSize={typography.meta}
        color={colors.inkBody}
        layout={{ marginTop: spacing.xxs }}
      >
        {entry.message}
      </Text>

      {metaText ? (
        <Text
          font={fonts.notoRegular}
          fontSize={typography.micro}
          color={colors.inkMuted}
          numberOfLines={3}
          ellipsizeMode="tail"
          layout={{ marginTop: spacing.xxs }}
        >
          {metaText}
        </Text>
      ) : null}
    </View>
  )
}

/**
 * Dev-only Pluto-style Observability Inspector (replaces Android Pluto debug tool):
 * - Network tab: live redacted HTTP transactions with status, duration, and expandable previews
 * - Logs tab: structured scoped logs with level filtering
 * - Metrics tab: KPI summary, performance spans, screen view trail, and captured exceptions
 */
export function DevInspectorScreen() {
  const insets = useSafeAreaInsets()
  const navigation = useNavigation<StackNavigationProp<RootStackParamList, 'DevInspector'>>()
  const { logger, telemetry } = useAppServices()
  const { count: bookmarkCount } = useBookmarksStore()

  const [activeTab, setActiveTab] = useState<InspectorTab>('network')
  const [logFilter, setLogFilter] = useState<LogFilter>('all')
  const [expandedTxId, setExpandedTxId] = useState<string | null>(null)

  const subscribeTelemetry = useCallback(
    (listener: () => void) => telemetry.subscribe(listener),
    [telemetry],
  )
  const getTelemetrySnapshot = useCallback(() => telemetry.getSnapshot(), [telemetry])
  const snapshot = useSyncExternalStore(subscribeTelemetry, getTelemetrySnapshot)

  const subscribeLogs = useCallback(
    (listener: () => void) => logger.subscribe(listener),
    [logger],
  )
  const getLogEntries = useCallback(() => logger.getEntries(), [logger])
  const logEntries = useSyncExternalStore(subscribeLogs, getLogEntries)

  const filteredLogs = useMemo(() => {
    if (logFilter === 'all') return logEntries
    return logEntries.filter((entry) => entry.level === logFilter)
  }, [logEntries, logFilter])

  const httpErrorCount = useMemo(
    () =>
      snapshot.httpTransactions.filter(
        (tx) => tx.errorMessage !== undefined || (tx.status !== undefined && tx.status >= 400),
      ).length,
    [snapshot.httpTransactions],
  )

  const avgLatencyMs = telemetry.getAverageHttpLatencyMs()
  const imageCacheSize = getImageLoaderCacheSize()
  const mockMode = isMockMode()

  const handleClose = useCallback(() => {
    navigation.goBack()
  }, [navigation])

  const handleClear = useCallback(() => {
    telemetry.clear()
    logger.clear()
    setExpandedTxId(null)
  }, [logger, telemetry])

  const handleToggleTx = useCallback((id: string) => {
    setExpandedTxId((prev) => (prev === id ? null : id))
  }, [])

  return (
    <View layout={{ flex: 1 }} style={{ background: colors.surface }}>
      {/* Modal Header */}
      <View
        layout={{
          paddingTop: insets.top + spacing.sm,
          paddingBottom: spacing.sm,
          paddingLeft: insets.left + spacing.md,
          paddingRight: insets.right + spacing.md,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
        style={{ background: colors.surface }}
      >
        <View layout={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text
            font={fonts.playfairExtraBold}
            fontSize={typography.appBarTitle}
            color={colors.black}
          >
            Dev Inspector
          </Text>

          <View
            layout={{
              marginLeft: spacing.xs,
              paddingHorizontal: spacing.xs,
              paddingVertical: 2,
            }}
            style={{
              background: mockMode ? colors.statusWarn : colors.statusSuccess,
              cornerRadius: radii.sm,
            }}
          >
            <Text font={fonts.notoBold} fontSize={typography.micro} color={colors.white}>
              {mockMode ? 'MOCK' : 'LIVE'}
            </Text>
          </View>
        </View>

        <View layout={{ flexDirection: 'row', alignItems: 'center' }}>
          <PressableView
            onPress={handleClear}
            layout={{
              paddingHorizontal: spacing.sm,
              paddingVertical: 6,
              marginRight: spacing.xs,
            }}
            style={{ background: colors.surfaceSubtle, cornerRadius: radii.full }}
          >
            <Text font={fonts.notoMedium} fontSize={typography.meta} color={colors.black}>
              Clear
            </Text>
          </PressableView>

          <PressableView
            onPress={handleClose}
            layout={{
              width: 34,
              height: 34,
              justifyContent: 'center',
              alignItems: 'center',
            }}
            style={{ background: colors.surfaceSubtle, cornerRadius: radii.full }}
          >
            <Image
              image={icons.close}
              resizeMode="contain"
              layout={{ width: 16, height: 16 }}
              style={{ tintColor: colors.black }}
            />
          </PressableView>
        </View>
      </View>

      {/* 3-Tab Segmented Switcher */}
      <View
        layout={{
          marginHorizontal: spacing.md,
          marginBottom: spacing.sm,
          padding: 3,
          flexDirection: 'row',
        }}
        style={{
          background: colors.surfaceSubtle,
          cornerRadius: radii.md,
          cornerCurve: 'continuous',
        }}
      >
        {(
          [
            { id: 'network', label: `Network (${snapshot.httpTransactions.length})` },
            { id: 'logs', label: `Logs (${logEntries.length})` },
            { id: 'metrics', label: 'Metrics' },
          ] as const
        ).map((tab) => {
          const active = activeTab === tab.id
          return (
            <PressableView
              key={tab.id}
              onPress={() => setActiveTab(tab.id)}
              pressScale={0.96}
              layout={{
                flex: 1,
                paddingVertical: spacing.xs,
                alignItems: 'center',
              }}
              style={{
                background: active ? colors.black : colors.surfaceSubtle,
                cornerRadius: radii.sm,
              }}
            >
              <Text
                font={fonts.notoSemiBold}
                fontSize={typography.meta}
                color={active ? colors.white : colors.inkMuted}
              >
                {tab.label}
              </Text>
            </PressableView>
          )
        })}
      </View>

      {/* Tab Content */}
      <ScrollView isNestedScrollingEnabled contentInsetAdjustmentBehavior="never">
        <ScrollViewContent
          layout={{
            paddingHorizontal: spacing.md,
            paddingBottom: insets.bottom + spacing.xl,
          }}
        >
          {activeTab === 'network' ? (
            <View>
              <View layout={{ flexDirection: 'row', marginBottom: spacing.sm }}>
                <MetricCard label="Requests" value={String(snapshot.httpTransactions.length)} />
                <View layout={{ width: spacing.xs }} />
                <MetricCard label="Avg Latency" value={`${avgLatencyMs} ms`} />
                <View layout={{ width: spacing.xs }} />
                <MetricCard label="Errors" value={String(httpErrorCount)} />
              </View>

              {snapshot.httpTransactions.length === 0 ? (
                <Text
                  font={fonts.notoRegular}
                  fontSize={typography.body}
                  color={colors.inkMuted}
                  textAlign="center"
                  layout={{ marginTop: spacing.xl }}
                >
                  No HTTP transactions recorded yet.
                </Text>
              ) : (
                snapshot.httpTransactions.map((tx) => (
                  <NetworkTransactionCard
                    key={tx.id}
                    tx={tx}
                    expanded={expandedTxId === tx.id}
                    onToggle={handleToggleTx}
                  />
                ))
              )}
            </View>
          ) : null}

          {activeTab === 'logs' ? (
            <View>
              <View layout={{ flexDirection: 'row', marginBottom: spacing.sm }}>
                {LOG_FILTERS.map((level) => {
                  const active = logFilter === level
                  return (
                    <PressableView
                      key={level}
                      onPress={() => setLogFilter(level)}
                      pressScale={0.95}
                      layout={{
                        paddingHorizontal: spacing.sm,
                        paddingVertical: 5,
                        marginRight: spacing.xs,
                      }}
                      style={{
                        background: active ? colors.black : colors.surfaceSubtle,
                        cornerRadius: radii.full,
                      }}
                    >
                      <Text
                        font={fonts.notoMedium}
                        fontSize={typography.micro}
                        color={active ? colors.white : colors.inkMuted}
                      >
                        {level.toUpperCase()}
                      </Text>
                    </PressableView>
                  )
                })}
              </View>

              {filteredLogs.length === 0 ? (
                <Text
                  font={fonts.notoRegular}
                  fontSize={typography.body}
                  color={colors.inkMuted}
                  textAlign="center"
                  layout={{ marginTop: spacing.xl }}
                >
                  No logs matching this filter.
                </Text>
              ) : (
                filteredLogs.map((entry) => <LogEntryCard key={entry.id} entry={entry} />)
              )}
            </View>
          ) : null}

          {activeTab === 'metrics' ? (
            <View>
              <View layout={{ flexDirection: 'row', marginBottom: spacing.xs }}>
                <MetricCard label="Bookmarks" value={String(bookmarkCount)} />
                <View layout={{ width: spacing.xs }} />
                <MetricCard label="Image Cache" value={String(imageCacheSize)} />
                <View layout={{ width: spacing.xs }} />
                <MetricCard label="Exceptions" value={String(snapshot.exceptions.length)} />
              </View>

              {/* Performance Spans */}
              <Text
                font={fonts.notoBold}
                fontSize={typography.body}
                color={colors.black}
                layout={{ marginTop: spacing.md, marginBottom: spacing.xs }}
              >
                {`Performance Spans (${snapshot.spans.length})`}
              </Text>
              {snapshot.spans.length === 0 ? (
                <Text font={fonts.notoRegular} fontSize={typography.meta} color={colors.inkMuted}>
                  Open an article to record WebView load spans.
                </Text>
              ) : (
                snapshot.spans.slice(0, 15).map((span) => (
                  <View
                    key={span.id}
                    layout={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: spacing.sm,
                      marginBottom: spacing.xxs,
                    }}
                    style={{ background: colors.surfaceSubtle, cornerRadius: radii.sm }}
                  >
                    <Text font={fonts.notoSemiBold} fontSize={typography.meta} color={colors.black}>
                      {span.name}
                    </Text>
                    <Text font={fonts.notoMedium} fontSize={typography.meta} color={colors.inkMuted}>
                      {`${Math.round(span.durationMs)} ms`}
                    </Text>
                  </View>
                ))
              )}

              {/* Screen Views */}
              <Text
                font={fonts.notoBold}
                fontSize={typography.body}
                color={colors.black}
                layout={{ marginTop: spacing.md, marginBottom: spacing.xs }}
              >
                {`Screen Views (${snapshot.screenViews.length})`}
              </Text>
              {snapshot.screenViews.slice(0, 15).map((view) => (
                <View
                  key={view.id}
                  layout={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: spacing.sm,
                    marginBottom: spacing.xxs,
                  }}
                  style={{ background: colors.surfaceSubtle, cornerRadius: radii.sm }}
                >
                  <Text font={fonts.notoMedium} fontSize={typography.meta} color={colors.black}>
                    {view.routeName}
                  </Text>
                  <Text font={fonts.notoRegular} fontSize={typography.micro} color={colors.inkMuted}>
                    {formatClockTime(view.timestamp)}
                  </Text>
                </View>
              ))}

              {/* Captured Exceptions */}
              {snapshot.exceptions.length > 0 ? (
                <View layout={{ marginTop: spacing.md }}>
                  <Text
                    font={fonts.notoBold}
                    fontSize={typography.body}
                    color={colors.statusError}
                    layout={{ marginBottom: spacing.xs }}
                  >
                    {`Captured Exceptions (${snapshot.exceptions.length})`}
                  </Text>
                  {snapshot.exceptions.slice(0, 10).map((exc) => (
                    <View
                      key={exc.id}
                      layout={{ padding: spacing.sm, marginBottom: spacing.xs }}
                      style={{ background: colors.surfaceSubtle, cornerRadius: radii.sm }}
                    >
                      <Text font={fonts.notoBold} fontSize={typography.meta} color={colors.statusError}>
                        {exc.name}
                      </Text>
                      <Text
                        font={fonts.notoRegular}
                        fontSize={typography.meta}
                        color={colors.inkBody}
                        layout={{ marginTop: 2 }}
                      >
                        {exc.message}
                      </Text>
                    </View>
                  ))}
                </View>
              ) : null}
            </View>
          ) : null}
        </ScrollViewContent>
      </ScrollView>
    </View>
  )
}
