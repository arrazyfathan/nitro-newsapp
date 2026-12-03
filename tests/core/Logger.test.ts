import { describe, expect, test } from 'bun:test'
import { Logger, type LogEntry } from '../../src/core/observability'

describe('Logger', () => {
  test('filters entries below minLevel and prefixes scoped child loggers', () => {
    const logger = new Logger({ minLevel: 'info', consoleOutput: false })
    const homeLogger = logger.scope('HomeFeed')
    const nestedLogger = homeLogger.scope('Pager')

    logger.debug('hidden debug')
    homeLogger.info('loaded page 1', { count: 10 })
    nestedLogger.warn('slow response')

    const entries = logger.getEntries()
    expect(entries).toHaveLength(2)
    expect(entries[0]?.scope).toBe('HomeFeed.Pager')
    expect(entries[0]?.level).toBe('warn')
    expect(entries[1]?.scope).toBe('HomeFeed')
    expect(entries[1]?.level).toBe('info')
  })

  test('redacts apiKey and Authorization secrets in messages and nested metadata', () => {
    const logger = new Logger({ minLevel: 'debug', consoleOutput: false })

    const circular: Record<string, unknown> = {
      apiKey: 'secret-value-1',
      nested: { authorization: 'Bearer abc123', safe: 'ok' },
    }
    circular.self = circular

    logger.info(
      'GET https://newsapi.org/v2/top-headlines?country=us&apiKey=secret-url-99 with Bearer tok_999',
      circular,
    )

    const entry = logger.getEntries()[0]
    expect(entry?.message).toContain('apiKey=REDACTED')
    expect(entry?.message).toContain('Bearer REDACTED')
    expect(entry?.message).not.toContain('secret-url-99')
    expect(entry?.message).not.toContain('tok_999')
    expect(entry?.meta?.apiKey).toBe('REDACTED')
    expect((entry?.meta?.nested as Record<string, unknown>)?.authorization).toBe('REDACTED')
    expect((entry?.meta?.nested as Record<string, unknown>)?.safe).toBe('ok')
    expect(entry?.meta?.self).toBe('[Circular]')
  })

  test('enforces ring buffer bound and notifies subscribers & sinks', () => {
    const sinkEntries: LogEntry[] = []
    let notifyCount = 0

    const logger = new Logger({
      minLevel: 'debug',
      maxEntries: 3,
      consoleOutput: false,
      sinks: [(entry) => sinkEntries.push(entry)],
    })

    const unsub = logger.subscribe(() => {
      notifyCount += 1
    })

    logger.info('msg 1')
    logger.info('msg 2')
    logger.info('msg 3')
    logger.info('msg 4')

    expect(logger.getEntries().map((e) => e.message)).toEqual(['msg 4', 'msg 3', 'msg 2'])
    expect(sinkEntries).toHaveLength(4)
    expect(notifyCount).toBe(4)

    unsub()
    logger.clear()
    expect(logger.getEntries()).toHaveLength(0)
    expect(notifyCount).toBe(4)
  })
})
