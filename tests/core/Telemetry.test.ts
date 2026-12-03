import { describe, expect, test } from 'bun:test'
import { createAppContainer } from '../../src/app/container'
import type { HttpFetchFn } from '../../src/core/network'
import {
  Telemetry,
  type CapturedExceptionEvent,
  type LogEntry,
  type ScreenViewEvent,
  type SpanEvent,
} from '../../src/core/observability'

describe('Telemetry & DI Container', () => {
  test('records HTTP transactions, screen views, spans, and exceptions and dispatches to sinks', () => {
    let clock = 100
    const telemetry = new Telemetry({
      maxHttpTransactions: 2,
      nowFn: () => clock,
    })

    const screens: ScreenViewEvent[] = []
    const spans: SpanEvent[] = []
    const exceptions: CapturedExceptionEvent[] = []

    const unsubSink = telemetry.addSink({
      onScreenView: (e) => screens.push(e),
      onSpan: (e) => spans.push(e),
      onException: (e) => exceptions.push(e),
    })

    telemetry.trackScreenView('TopHeadlines')
    const span = telemetry.startSpan('hydrateBookmarks')
    clock = 112.5
    const finishedSpan = span.end({ count: 4, apiKey: 'must-hide' })

    telemetry.captureException(new Error('Failed loading https://x.test?apiKey=abc123'), {
      screen: 'ArticleDetail',
    })

    telemetry.recordHttpTransaction({
      id: 'req_1',
      method: 'GET',
      url: 'https://newsapi.org/v2/top-headlines?apiKey=rawsecret',
      status: 200,
      durationMs: 120,
      source: 'live',
      timestamp: Date.now(),
    })
    telemetry.recordHttpTransaction({
      id: 'req_2',
      method: 'GET',
      url: 'https://newsapi.org/v2/everything?q=tech',
      status: 200,
      durationMs: 80,
      source: 'live',
      timestamp: Date.now(),
    })
    telemetry.recordHttpTransaction({
      id: 'req_3',
      method: 'GET',
      url: 'https://newsapi.org/v2/everything?q=ai',
      status: 500,
      durationMs: 200,
      source: 'live',
      errorKind: 'http',
      timestamp: Date.now(),
    })

    const snap = telemetry.getSnapshot()
    expect(screens).toHaveLength(1)
    expect(spans).toHaveLength(1)
    expect(finishedSpan.durationMs).toBe(12.5)
    expect(finishedSpan.meta?.apiKey).toBe('REDACTED')

    expect(exceptions).toHaveLength(1)
    expect(exceptions[0]?.message).toContain('apiKey=REDACTED')
    expect(exceptions[0]?.message).not.toContain('abc123')

    // Bounded to maxHttpTransactions = 2 (keeps latest 2: req_3 and req_2)
    expect(snap.httpTransactions).toHaveLength(2)
    expect(snap.httpTransactions[0]?.id).toBe('req_3')
    expect(telemetry.getAverageHttpLatencyMs()).toBe(140)

    unsubSink()
    telemetry.clear()
    expect(telemetry.getSnapshot().httpTransactions).toHaveLength(0)
  })

  test('createAppContainer wires HttpClient -> Logger & Telemetry & external sink end-to-end', async () => {
    const sinkLogs: LogEntry[] = []
    let txCount = 0

    const mockFetch: HttpFetchFn = async (url) => ({
      ok: true,
      status: 200,
      statusText: 'OK',
      url,
      headers: { get: () => 'application/json' },
      text: async () => JSON.stringify({ status: 'ok', articles: [] }),
    })

    const container = createAppContainer({
      apiKeyProvider: () => 'live-secret-key',
      fetchFn: mockFetch,
      minLogLevel: 'debug',
      consoleOutput: false,
      sinks: [
        {
          onLog: (entry) => sinkLogs.push(entry),
          onHttpTransaction: () => {
            txCount += 1
          },
        },
      ],
    })

    await container.httpClient.get('top-headlines', { query: { country: 'us' } })

    expect(txCount).toBe(1)
    expect(container.telemetry.getSnapshot().httpTransactions).toHaveLength(1)
    expect(container.telemetry.getSnapshot().httpTransactions[0]?.url).toContain('apiKey=REDACTED')
    expect(sinkLogs.length).toBeGreaterThanOrEqual(2)
    for (const entry of sinkLogs) {
      expect(entry.message).not.toContain('live-secret-key')
    }
  })
})
