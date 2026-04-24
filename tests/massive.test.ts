// Phase 2 — Edge function proxy tests (CLAUDE.md §5).
// We unit-test the handler directly with a fake Request and stub global
// fetch. The contract we care about:
//   1. Non-GET rejected (405)
//   2. Missing MASSIVE_API_KEY rejected (500)
//   3. /api/massive prefix is stripped before hitting Polygon
//   4. A client-supplied `apikey` param is dropped (can't be used to bypass
//      the server-injected Authorization header)
//   5. Snapshot endpoints get 30s shared-edge cache; everything else is
//      no-store (the 5 req/min rate limit lives-or-dies on this)
//   6. Upstream status propagates to the client

import { beforeEach, describe, expect, test, vi } from 'vitest'
import handler from '../api/massive'

function makeRequest(url: string, init?: RequestInit): Request {
  return new Request(url, init)
}

function mockUpstream(opts: {
  status?: number
  body?: unknown
  contentType?: string
}) {
  const body = opts.body === undefined ? {} : opts.body
  const response = new Response(JSON.stringify(body), {
    status: opts.status ?? 200,
    headers: {
      'content-type': opts.contentType ?? 'application/json',
    },
  })
  const spy = vi.fn(async (_url: string, _init?: RequestInit) => response)
  vi.stubGlobal('fetch', spy)
  return spy
}

describe('massive edge proxy', () => {
  beforeEach(() => {
    process.env.MASSIVE_API_KEY = 'test-key'
  })

  test('rejects non-GET with 405', async () => {
    mockUpstream({})
    const res = await handler(
      makeRequest('https://app.test/api/massive/v3/reference/tickers', {
        method: 'POST',
      }),
    )
    expect(res.status).toBe(405)
  })

  test('returns 500 when MASSIVE_API_KEY is missing', async () => {
    delete process.env.MASSIVE_API_KEY
    mockUpstream({})
    const res = await handler(
      makeRequest('https://app.test/api/massive/v3/reference/tickers'),
    )
    expect(res.status).toBe(500)
  })

  test('strips the /api/massive prefix and forwards params upstream', async () => {
    const spy = mockUpstream({ body: { results: [] } })
    await handler(
      makeRequest(
        'https://app.test/api/massive/v3/reference/tickers?type=CS&limit=50',
      ),
    )
    expect(spy).toHaveBeenCalledOnce()
    const url = new URL(spy.mock.calls[0][0])
    expect(url.origin).toBe('https://api.polygon.io')
    expect(url.pathname).toBe('/v3/reference/tickers')
    expect(url.searchParams.get('type')).toBe('CS')
    expect(url.searchParams.get('limit')).toBe('50')
  })

  test('drops client-supplied apikey param and sends Authorization header', async () => {
    const spy = mockUpstream({ body: {} })
    await handler(
      makeRequest(
        'https://app.test/api/massive/v3/reference/tickers?apikey=attacker',
      ),
    )
    const [calledUrl, calledInit] = spy.mock.calls[0]
    expect(new URL(calledUrl).searchParams.get('apikey')).toBeNull()
    const headers = new Headers(calledInit?.headers)
    expect(headers.get('authorization')).toBe('Bearer test-key')
  })

  test('applies snapshot cache-control on /v2/snapshot paths', async () => {
    mockUpstream({ body: { tickers: [] } })
    const res = await handler(
      makeRequest(
        'https://app.test/api/massive/v2/snapshot/locale/us/markets/stocks/gainers',
      ),
    )
    expect(res.headers.get('cache-control')).toBe(
      's-maxage=30, stale-while-revalidate=60',
    )
  })

  test('uses no-store cache-control on non-snapshot paths', async () => {
    mockUpstream({ body: {} })
    const res = await handler(
      makeRequest('https://app.test/api/massive/v3/reference/tickers'),
    )
    expect(res.headers.get('cache-control')).toBe('no-store')
  })

  test('uses no-store cache-control when upstream errors, even on snapshot paths', async () => {
    mockUpstream({ status: 429, body: { error: 'rate limited' } })
    const res = await handler(
      makeRequest(
        'https://app.test/api/massive/v2/snapshot/locale/us/markets/stocks/gainers',
      ),
    )
    expect(res.headers.get('cache-control')).toBe('no-store')
  })

  test('propagates upstream status to the client', async () => {
    mockUpstream({ status: 429, body: { error: 'rate limited' } })
    const res = await handler(
      makeRequest('https://app.test/api/massive/v3/reference/tickers'),
    )
    expect(res.status).toBe(429)
  })
})
