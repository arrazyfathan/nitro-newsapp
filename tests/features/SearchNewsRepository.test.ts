import { describe, expect, it } from 'bun:test'
import { createAppContainer } from '../../src/app/container'
import { isAppError, type HttpFetchFn } from '../../src/core/network'
import { InMemoryStorage } from '../helpers/InMemoryStorage'

describe('SearchNewsRepository & SearchNewsUseCase', () => {
  it('fetches live /v2/everything search results with query, sortBy, and apiKey', async () => {
    let capturedUrl = ''
    const fetchFn: HttpFetchFn = async (url) => {
      capturedUrl = url
      return new Response(
        JSON.stringify({
          status: 'ok',
          totalResults: 2,
          articles: [
            {
              source: { id: 'the-verge', name: 'The Verge' },
              author: 'Alex',
              title: 'NitroUI ships native list recycling',
              description: 'Zero-bridge performance on iOS and Android.',
              url: 'https://theverge.com/nitroui-list',
              urlToImage: 'https://cdn.theverge.com/list.jpg',
              publishedAt: '2026-06-01T10:00:00Z',
              content: 'Full article body',
            },
            {
              source: { id: null, name: '[Removed]' },
              author: null,
              title: '[Removed]',
              description: '[Removed]',
              url: 'https://removed.com',
              urlToImage: null,
              publishedAt: '2026-06-01T09:00:00Z',
              content: null,
            },
          ],
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      )
    }

    const container = createAppContainer({
      apiKeyProvider: () => 'live_search_key_999',
      fetchFn,
      storage: new InMemoryStorage(),
      consoleOutput: false,
    })

    const result = await container.searchNewsUseCase({ query: '  NitroUI  ' })

    expect(capturedUrl).toContain('everything?')
    expect(capturedUrl).toContain('q=NitroUI')
    expect(capturedUrl).toContain('sortBy=publishedAt')
    expect(capturedUrl).toContain('apiKey=live_search_key_999')
    expect(result.query).toBe('NitroUI')
    expect(result.articles).toHaveLength(1)
    expect(result.articles[0]?.title).toBe('NitroUI ships native list recycling')
  })

  it('returns empty results without calling network when query is shorter than 4 chars', async () => {
    let fetchCalls = 0
    const fetchFn: HttpFetchFn = async () => {
      fetchCalls += 1
      return new Response('{}', { status: 200 })
    }

    const container = createAppContainer({
      apiKeyProvider: () => 'live_search_key_999',
      fetchFn,
      storage: new InMemoryStorage(),
      consoleOutput: false,
    })

    const result = await container.searchNewsUseCase({ query: '  AI ' })

    expect(fetchCalls).toBe(0)
    expect(result.articles).toHaveLength(0)
    expect(result.totalResults).toBe(0)
  })

  it('falls back to mock search fixtures and records telemetry when apiKey is empty', async () => {
    const container = createAppContainer({
      apiKeyProvider: () => '',
      storage: new InMemoryStorage(),
      consoleOutput: false,
    })

    const result = await container.searchNewsUseCase({ query: 'guardian' })

    expect(result.query).toBe('guardian')
    expect(result.articles.length).toBeGreaterThan(0)
    expect(container.telemetry.getSnapshot().httpTransactions.at(-1)?.source).toBe('mock')
  })

  it('propagates AbortSignal cancellation as AppError(cancelled)', async () => {
    const controller = new AbortController()
    const fetchFn: HttpFetchFn = async (_url, init) => {
      return new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => {
          reject(new DOMException('Aborted', 'AbortError'))
        })
      })
    }

    const container = createAppContainer({
      apiKeyProvider: () => 'live_search_key_999',
      fetchFn,
      storage: new InMemoryStorage(),
      consoleOutput: false,
    })

    const pending = container.searchNewsUseCase({
      query: 'technology',
      signal: controller.signal,
    })
    controller.abort()

    try {
      await pending
      throw new Error('Expected cancelled error')
    } catch (error) {
      expect(isAppError(error)).toBe(true)
      if (isAppError(error)) {
        expect(error.kind).toBe('cancelled')
      }
    }
  })
})
