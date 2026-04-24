const BASE = '/api/massive'

export class MassiveApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
    this.name = 'MassiveApiError'
  }
}

export async function massiveFetch<T>(
  path: string,
  params?: Record<string, string | number | undefined>,
): Promise<T> {
  const search = new URLSearchParams()
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      if (v === undefined) continue
      search.set(k, String(v))
    }
  }
  const query = search.toString()
  const url = BASE + path + (query ? `?${query}` : '')

  const response = await fetch(url, {
    headers: { Accept: 'application/json' },
  })

  if (!response.ok) {
    let message = `Request failed with status ${response.status}`
    try {
      const body = (await response.json()) as { error?: string; message?: string }
      if (body.error) message = body.error
      else if (body.message) message = body.message
    } catch {
      // upstream body wasn't JSON — keep the generic message
    }
    throw new MassiveApiError(response.status, message)
  }

  return (await response.json()) as T
}
