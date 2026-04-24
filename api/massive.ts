// Edge proxy to api.polygon.io (rebranded as Massive). Keeps the API key off
// the client bundle and adds 30s shared-edge cache on snapshot endpoints to
// soften the 5 req/min free-tier limit.

export const config = {
  runtime: 'edge',
}

const UPSTREAM = 'https://api.polygon.io'
const SNAPSHOT_PREFIX = '/v2/snapshot'

export default async function handler(request: Request): Promise<Response> {
  if (request.method !== 'GET') {
    return json({ error: 'Method not allowed.' }, 405)
  }

  const apiKey = process.env.MASSIVE_API_KEY
  if (!apiKey) {
    return json({ error: 'Server missing MASSIVE_API_KEY env var.' }, 500)
  }

  const url = new URL(request.url)
  const polygonPath = url.pathname.replace(/^\/api\/massive/, '')
  if (!polygonPath.startsWith('/')) {
    return json({ error: 'Missing upstream path.' }, 400)
  }

  const upstreamUrl = new URL(UPSTREAM + polygonPath)
  for (const [k, v] of url.searchParams) {
    if (k.toLowerCase() === 'apikey') continue
    upstreamUrl.searchParams.set(k, v)
  }

  const upstream = await fetch(upstreamUrl.toString(), {
    headers: {
      Authorization: `Bearer ${apiKey}`,
      Accept: 'application/json',
    },
  })

  const body = await upstream.arrayBuffer()
  const isSnapshot = polygonPath.startsWith(SNAPSHOT_PREFIX)
  const cacheControl =
    upstream.ok && isSnapshot
      ? 's-maxage=30, stale-while-revalidate=60'
      : 'no-store'

  return new Response(body, {
    status: upstream.status,
    headers: {
      'content-type':
        upstream.headers.get('content-type') ?? 'application/json',
      'cache-control': cacheControl,
    },
  })
}

function json(payload: unknown, status: number): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}
