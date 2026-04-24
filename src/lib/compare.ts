// Compare basket — URL-driven (`?compare=AAPL,MSFT,NVDA`), capped at 4 tickers.
// Lives in lib/ not store/ because the source of truth is the URL (§4 State arch
// rules: filter state in URL, never Zustand).

import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'

export const MAX_COMPARE = 4

function parse(raw: string | null): string[] {
  if (!raw) return []
  const seen = new Set<string>()
  const out: string[] = []
  for (const part of raw.split(',')) {
    const t = part.trim().toUpperCase()
    if (!t || seen.has(t)) continue
    seen.add(t)
    out.push(t)
  }
  return out
}

export function useCompare() {
  const [params, setParams] = useSearchParams()
  const tickers = useMemo(() => parse(params.get('compare')), [params])

  const write = useCallback(
    (next: string[]) => {
      const qs = new URLSearchParams(params)
      if (next.length === 0) qs.delete('compare')
      else qs.set('compare', next.join(','))
      setParams(qs, { replace: true })
    },
    [params, setParams],
  )

  const add = useCallback(
    (ticker: string) => {
      const t = ticker.trim().toUpperCase()
      if (!t) return
      if (tickers.includes(t)) return
      if (tickers.length >= MAX_COMPARE) {
        toast.error(
          `Max ${MAX_COMPARE} tickers in compare — remove one to add another.`,
          { id: 'compare-limit' },
        )
        return
      }
      write([...tickers, t])
    },
    [tickers, write],
  )

  const remove = useCallback(
    (ticker: string) => write(tickers.filter((t) => t !== ticker)),
    [tickers, write],
  )

  const toggle = useCallback(
    (ticker: string) => {
      const t = ticker.trim().toUpperCase()
      if (tickers.includes(t)) remove(t)
      else add(t)
    },
    [tickers, add, remove],
  )

  const has = useCallback((ticker: string) => tickers.includes(ticker), [tickers])

  return { tickers, add, remove, toggle, has, atLimit: tickers.length >= MAX_COMPARE }
}
