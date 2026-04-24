// Phase 3 — API layer tests (CLAUDE.md §5).
// massiveFetch is the single fetch wrapper the whole app goes through. If it
// drifts on URL construction or error shape, every data surface breaks.

import { beforeEach, describe, expect, test, vi } from 'vitest'
import { MassiveApiError, massiveFetch } from '@/lib/api'

function mockFetch(response: {
  ok?: boolean
  status?: number
  body?: unknown
}) {
  const status = response.status ?? 200
  const ok = response.ok ?? (status >= 200 && status < 300)
  const spy = vi.fn(
    async (_url: string, _init?: RequestInit) =>
      new Response(JSON.stringify(response.body ?? {}), {
        status,
        headers: { 'content-type': 'application/json' },
      }),
  )
  vi.stubGlobal('fetch', spy)
  return { spy, ok }
}

describe('massiveFetch', () => {
  beforeEach(() => {
    vi.unstubAllGlobals()
  })

  test('hits /api/massive + path with no params', async () => {
    const { spy } = mockFetch({ body: { ok: true } })
    await massiveFetch('/v3/reference/tickers')
    expect(spy).toHaveBeenCalledOnce()
    const url = spy.mock.calls[0][0]
    expect(url).toBe('/api/massive/v3/reference/tickers')
  })

  test('encodes params and omits undefined values', async () => {
    const { spy } = mockFetch({ body: {} })
    await massiveFetch('/v3/reference/tickers', {
      type: 'CS',
      limit: 50,
      cursor: undefined,
      search: 'apple inc',
    })
    const url = spy.mock.calls[0][0]
    const parsed = new URL(url, 'https://app.test')
    expect(parsed.pathname).toBe('/api/massive/v3/reference/tickers')
    expect(parsed.searchParams.get('type')).toBe('CS')
    expect(parsed.searchParams.get('limit')).toBe('50')
    expect(parsed.searchParams.get('search')).toBe('apple inc')
    expect(parsed.searchParams.has('cursor')).toBe(false)
  })

  test('returns parsed JSON on 2xx', async () => {
    mockFetch({ body: { results: [{ ticker: 'AAPL' }] } })
    const data = await massiveFetch<{ results: { ticker: string }[] }>(
      '/v3/reference/tickers',
    )
    expect(data.results[0].ticker).toBe('AAPL')
  })

  test('throws MassiveApiError with upstream status on non-2xx', async () => {
    mockFetch({ status: 429, body: { error: 'rate limited' } })
    await expect(massiveFetch('/v3/reference/tickers')).rejects.toBeInstanceOf(
      MassiveApiError,
    )
    await expect(massiveFetch('/v3/reference/tickers')).rejects.toMatchObject({
      status: 429,
      message: 'rate limited',
    })
  })

  test('falls back to generic message when error body has no error/message', async () => {
    mockFetch({ status: 500, body: { unrelated: true } })
    await expect(massiveFetch('/v3/reference/tickers')).rejects.toMatchObject({
      status: 500,
      message: 'Request failed with status 500',
    })
  })

  test('tolerates non-JSON error bodies', async () => {
    const spy = vi.fn(
      async (_url: string, _init?: RequestInit) =>
        new Response('<html>upstream is down</html>', {
          status: 502,
          headers: { 'content-type': 'text/html' },
        }),
    )
    vi.stubGlobal('fetch', spy)
    await expect(massiveFetch('/v3/reference/tickers')).rejects.toMatchObject({
      status: 502,
    })
  })
})
