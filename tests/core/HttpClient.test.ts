import { describe, expect, test } from 'bun:test'
import {
  AppError,
  HttpClient,
  createApiKeyInterceptor,
  createObservabilityInterceptor,
  getMockSearchResults,
  getMockTopHeadlines,
  isAppError,
  isRetryableError,
  redactHeaders,
  redactUrlSecrets,
  type HttpFetchFn,
  type HttpResponseLike,
  type HttpTransactionEvent,
} from '../../src/core/network'

function jsonResponse(body: unknown, status = 200, url = 'https://newsapi.org/v2/top-headlines'): HttpResponseLike {
  const raw = typeof body === 'string' ? body : JSON.stringify(body)
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText: status === 200 ? 'OK' : 'Error',
    url,
    headers: {
      get: () => 'application/json',
    },
    text: async () => raw,
  }
}

const instantSleep = async () => {}

describe('HttpClient & Interceptors', () => {
  test('injects apiKey via interceptor and redacts apiKey in observability logs & transactions', async () => {
    const requestedUrls: string[] = []
    const transactions: HttpTransactionEvent[] = []
    const loggedMessages: string[] = []

    const mockFetch: HttpFetchFn = async (url) => {
      requestedUrls.push(url)
      return jsonResponse({ status: 'ok', totalResults: 1, articles: [] }, 200, url)
    }

    const client = new HttpClient({
      baseUrl: 'https://newsapi.org/v2/',
      fetchFn: mockFetch,
      sleepFn: instantSleep,
      interceptors: [
        createApiKeyInterceptor(() => 'super-secret-key-123'),
        createObservabilityInterceptor({
          onTransaction: (tx) => transactions.push(tx),
          onLog: (_level, message) => loggedMessages.push(message),
        }),
      ],
    })

    const data = await client.get<{ status: string }>('top-headlines', {
      query: { country: 'us', page: 1, pageSize: 10 },
    })

    expect(data.status).toBe('ok')
    expect(requestedUrls[0]).toContain('apiKey=super-secret-key-123')
    expect(transactions).toHaveLength(1)
    expect(transactions[0]?.url).toContain('apiKey=REDACTED')
    expect(transactions[0]?.url).not.toContain('super-secret-key-123')
    for (const msg of loggedMessages) {
      expect(msg).not.toContain('super-secret-key-123')
    }
  })

  test('retries transient 503 errors with exponential backoff and succeeds on later attempt', async () => {
    let calls = 0
    const delays: number[] = []

    const mockFetch: HttpFetchFn = async () => {
      calls += 1
      if (calls < 3) {
        return jsonResponse({ status: 'error', message: 'Service Unavailable' }, 503)
      }
      return jsonResponse({ ok: true }, 200)
    }

    const client = new HttpClient({
      baseUrl: 'https://newsapi.org/v2/',
      maxRetries: 2,
      retryBaseDelayMs: 100,
      fetchFn: mockFetch,
      sleepFn: async (ms) => {
        delays.push(ms)
      },
    })

    const result = await client.get<{ ok: boolean }>('top-headlines')
    expect(result.ok).toBe(true)
    expect(calls).toBe(3)
    expect(delays).toEqual([100, 200])
  })

  test('does NOT retry 401 client errors and extracts NewsAPI error code/message', async () => {
    let calls = 0

    const mockFetch: HttpFetchFn = async () => {
      calls += 1
      return jsonResponse(
        {
          status: 'error',
          code: 'apiKeyInvalid',
          message: 'Your API key is invalid or incorrect.',
        },
        401,
      )
    }

    const client = new HttpClient({
      baseUrl: 'https://newsapi.org/v2/',
      maxRetries: 2,
      fetchFn: mockFetch,
      sleepFn: instantSleep,
    })

    try {
      await client.get('top-headlines')
      expect.unreachable('Expected 401 to throw AppError')
    } catch (err) {
      expect(isAppError(err)).toBe(true)
      const appErr = err as AppError
      expect(appErr.kind).toBe('http')
      expect(appErr.status).toBe(401)
      expect(appErr.apiCode).toBe('apiKeyInvalid')
      expect(appErr.message).toBe('Your API key is invalid or incorrect.')
      expect(isRetryableError(appErr)).toBe(false)
    }

    expect(calls).toBe(1)
  })

  test('maps invalid JSON body to AppError(parse) without retrying', async () => {
    let calls = 0
    const mockFetch: HttpFetchFn = async () => {
      calls += 1
      return jsonResponse('<html>not json</html>', 200)
    }

    const client = new HttpClient({
      baseUrl: 'https://newsapi.org/v2/',
      maxRetries: 2,
      fetchFn: mockFetch,
      sleepFn: instantSleep,
    })

    try {
      await client.get('top-headlines')
      expect.unreachable('Expected invalid JSON to throw')
    } catch (err) {
      expect(isAppError(err)).toBe(true)
      expect((err as AppError).kind).toBe('parse')
    }
    expect(calls).toBe(1)
  })

  test('cancels in-flight request via caller AbortSignal without retrying', async () => {
    let calls = 0
    const externalController = new AbortController()

    const mockFetch: HttpFetchFn = (_url, init) =>
      new Promise((_resolve, reject) => {
        calls += 1
        init?.signal?.addEventListener('abort', () => {
          const err = new Error('aborted')
          err.name = 'AbortError'
          reject(err)
        })
      })

    const client = new HttpClient({
      baseUrl: 'https://newsapi.org/v2/',
      maxRetries: 2,
      fetchFn: mockFetch,
      sleepFn: instantSleep,
    })

    const promise = client.get('everything', {
      query: { q: 'nitro' },
      signal: externalController.signal,
    })
    externalController.abort()

    try {
      await promise
      expect.unreachable('Expected abort to throw cancelled AppError')
    } catch (err) {
      expect(isAppError(err)).toBe(true)
      expect((err as AppError).kind).toBe('cancelled')
    }
    expect(calls).toBe(1)
  })

  test('aborts with AppError(timeout) when request exceeds timeoutMs', async () => {
    const mockFetch: HttpFetchFn = (_url, init) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => {
          const err = new Error('aborted')
          err.name = 'AbortError'
          reject(err)
        })
      })

    const client = new HttpClient({
      baseUrl: 'https://newsapi.org/v2/',
      timeoutMs: 25,
      maxRetries: 0,
      fetchFn: mockFetch,
      sleepFn: instantSleep,
    })

    try {
      await client.get('top-headlines')
      expect.unreachable('Expected timeout to throw')
    } catch (err) {
      expect(isAppError(err)).toBe(true)
      expect((err as AppError).kind).toBe('timeout')
    }
  })

  test('redactUrlSecrets and redactHeaders strip sensitive credentials', () => {
    expect(
      redactUrlSecrets('https://newsapi.org/v2/top-headlines?country=us&apiKey=secret99&page=1'),
    ).toBe('https://newsapi.org/v2/top-headlines?country=us&apiKey=REDACTED&page=1')

    expect(
      redactHeaders({
        Accept: 'application/json',
        Authorization: 'Bearer xyz',
        'X-Api-Key': 'abc',
      }),
    ).toEqual({
      Accept: 'application/json',
      Authorization: 'REDACTED',
      'X-Api-Key': 'REDACTED',
    })
  })
})

describe('Mock NewsAPI Fixtures', () => {
  test('paginates mock top headlines cleanly across multiple pages', () => {
    const page1 = getMockTopHeadlines(1, 10)
    const page2 = getMockTopHeadlines(2, 10)
    const page3 = getMockTopHeadlines(3, 10)
    const page4 = getMockTopHeadlines(4, 10)

    expect(page1.status).toBe('ok')
    expect(page1.totalResults).toBe(25)
    expect(page1.articles).toHaveLength(10)
    expect(page2.articles).toHaveLength(10)
    expect(page3.articles).toHaveLength(5)
    expect(page4.articles).toHaveLength(0)
  })

  test('filters mock search results case-insensitively', () => {
    const matches = getMockSearchResults('GUARDIAN')
    expect(matches.status).toBe('ok')
    expect(matches.articles.length).toBeGreaterThan(0)

    const empty = getMockSearchResults('zzzz-no-match-9999')
    expect(empty.articles).toHaveLength(0)
  })
})
