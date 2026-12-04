import { describe, expect, test } from 'bun:test'
import { createAppContainer } from '../../src/app/container'
import type { HttpFetchFn } from '../../src/core/network'

describe('TopHeadlinesRepository & GetTopHeadlinesUseCase', () => {
  test('fetches live paginated headlines with country, page, pageSize, and apiKey', async () => {
    const urls: string[] = []
    const mockFetch: HttpFetchFn = async (url) => {
      urls.push(url)
      return {
        ok: true,
        status: 200,
        statusText: 'OK',
        url,
        headers: { get: () => 'application/json' },
        text: async () =>
          JSON.stringify({
            status: 'ok',
            totalResults: 25,
            articles: [
              {
                source: { id: 'reuters', name: 'Reuters' },
                title: 'Headline 1',
                description: 'Summary 1',
                url: 'https://reuters.com/1',
                urlToImage: 'https://reuters.com/1.jpg',
                publishedAt: '2026-12-03T10:00:00Z',
              },
            ],
          }),
      }
    }

    const container = createAppContainer({
      apiKeyProvider: () => 'live-key',
      useMockMode: () => false,
      fetchFn: mockFetch,
      consoleOutput: false,
    })

    const page1 = await container.getTopHeadlinesUseCase.execute({
      page: 1,
      pageSize: 10,
      country: 'us',
    })

    expect(urls[0]).toContain('top-headlines')
    expect(urls[0]).toContain('country=us')
    expect(urls[0]).toContain('page=1')
    expect(urls[0]).toContain('pageSize=10')
    expect(urls[0]).toContain('apiKey=live-key')
    expect(page1.articles).toHaveLength(1)
    expect(page1.hasMore).toBe(true)
    expect(page1.totalResults).toBe(25)
  })

  test('falls back to mock fixtures and records mock telemetry when apiKey is empty', async () => {
    let fetchCalled = false
    const container = createAppContainer({
      apiKeyProvider: () => '',
      fetchFn: async () => {
        fetchCalled = true
        throw new Error('Should not call network in mock mode')
      },
      consoleOutput: false,
    })

    const page1 = await container.getTopHeadlinesUseCase.execute({ page: 1, pageSize: 10 })
    const page3 = await container.getTopHeadlinesUseCase.execute({ page: 3, pageSize: 10 })

    expect(fetchCalled).toBe(false)
    expect(page1.articles).toHaveLength(10)
    expect(page1.hasMore).toBe(true)
    expect(page3.articles).toHaveLength(5)
    expect(page3.hasMore).toBe(false)

    const txs = container.telemetry.getSnapshot().httpTransactions
    expect(txs).toHaveLength(2)
    expect(txs[0]?.source).toBe('mock')
  })
})
