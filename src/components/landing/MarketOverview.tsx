import { Link } from 'react-router-dom'
import { Skeleton } from '@/components/ui/skeleton'
import { pctSigned, usd } from '@/lib/format'
import { useMarketSnapshot } from '@/lib/queries'
import { cn } from '@/lib/utils'
import type { SnapshotQuote } from '@/types/api'

const INDICES: { ticker: string; label: string }[] = [
  { ticker: 'SPY', label: 'S&P 500' },
  { ticker: 'QQQ', label: 'Nasdaq' },
  { ticker: 'DIA', label: 'Dow' },
  { ticker: 'IWM', label: 'Russell 2000' },
]

const SECTORS: { ticker: string; label: string }[] = [
  { ticker: 'XLK', label: 'Technology' },
  { ticker: 'XLC', label: 'Comm Services' },
  { ticker: 'XLF', label: 'Financials' },
  { ticker: 'XLV', label: 'Healthcare' },
  { ticker: 'XLI', label: 'Industrials' },
  { ticker: 'XLP', label: 'Staples' },
  { ticker: 'XLU', label: 'Utilities' },
  { ticker: 'XLE', label: 'Energy' },
  { ticker: 'XLB', label: 'Materials' },
  { ticker: 'XLRE', label: 'Real Estate' },
  { ticker: 'XLY', label: 'Discretionary' },
]

const ALL_TICKERS = [...INDICES, ...SECTORS].map((x) => x.ticker)

// Daily change = most recent *completed* session's open-to-close move.
// We read prevDay rather than day so the number is stable across the whole
// trading day (doesn't flicker with intraday quotes).
function dailyChange(quote: SnapshotQuote | undefined): number | null {
  if (!quote || !quote.prevDay.o) return null
  return (quote.prevDay.c - quote.prevDay.o) / quote.prevDay.o
}

// The session prevDay refers to is "most recent completed weekday" in ET.
// Weekend-aware but does not know about market holidays — acceptable for a
// demo landing page; if this matters in production, read the date from
// polygon's /v1/marketstatus/upcoming endpoint instead.
function prevSessionDate(): Date {
  const todayET = new Date().toLocaleDateString('en-US', {
    timeZone: 'America/New_York',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
  const [m, d, y] = todayET.split('/').map(Number)
  const cursor = new Date(Date.UTC(y, m - 1, d))
  cursor.setUTCDate(cursor.getUTCDate() - 1)
  while (cursor.getUTCDay() === 0 || cursor.getUTCDay() === 6) {
    cursor.setUTCDate(cursor.getUTCDate() - 1)
  }
  return cursor
}

const sessionDateLabel = new Intl.DateTimeFormat('en-US', {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
})

export default function MarketOverview() {
  const { data, isLoading, error } = useMarketSnapshot(ALL_TICKERS)

  const quoteByTicker = new Map<string, SnapshotQuote>()
  if (data?.tickers) {
    for (const q of data.tickers) quoteByTicker.set(q.ticker, q)
  }

  const sessionLabel = sessionDateLabel.format(prevSessionDate())

  return (
    <section className="mx-auto max-w-4xl px-8 pb-16">
      <div className="mb-8">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="text-2xl font-semibold tracking-tight text-neutral-900">
            Market overview
          </h2>
          <p className="font-mono text-xs uppercase tracking-wide text-neutral-500">
            {sessionLabel} · 9:30 AM – 4:00 PM ET
          </p>
        </div>
        <p className="mt-2 text-sm text-neutral-500">
          Open-to-close moves from the most recent completed US trading
          session. Values update once per day after market close.
        </p>
      </div>

      {error ? (
        <p className="rounded-lg border border-neutral-200 bg-white px-6 py-8 text-sm text-neutral-500">
          Couldn't load market data. Try again in a moment.
        </p>
      ) : (
        <>
          <h3 className="mb-3 text-sm font-medium text-neutral-700">
            Major indices
          </h3>
          <IndicesStrip quotes={quoteByTicker} loading={isLoading} />

          <h3 className="mb-3 mt-8 text-sm font-medium text-neutral-700">
            Sector performance{' '}
            <span className="text-neutral-500">(via SPDR ETFs)</span>
          </h3>
          <SectorBars quotes={quoteByTicker} loading={isLoading} />
        </>
      )}
    </section>
  )
}

function IndicesStrip({
  quotes,
  loading,
}: {
  quotes: Map<string, SnapshotQuote>
  loading: boolean
}) {
  return (
    <div className="grid grid-cols-4 gap-3">
      {INDICES.map((index) => {
        const quote = quotes.get(index.ticker)
        const change = dailyChange(quote)
        return (
          <Link
            key={index.ticker}
            to={`/workbench?selected=${index.ticker}`}
            className="group rounded-lg border border-neutral-200 bg-white p-4 transition-colors hover:border-neutral-300"
          >
            <p className="text-xs uppercase tracking-wide text-neutral-500">
              {index.label}
            </p>
            <p className="font-mono text-xs text-neutral-400">
              {index.ticker}
            </p>
            {loading ? (
              <>
                <Skeleton className="mt-3 h-6 w-20" />
                <Skeleton className="mt-2 h-4 w-14" />
              </>
            ) : quote ? (
              <>
                <p className="mt-3 font-mono text-2xl font-semibold text-neutral-900">
                  {usd.format(quote.prevDay.c)}
                </p>
                <p
                  className={cn(
                    'mt-1 font-mono text-sm',
                    changeColor(change),
                  )}
                >
                  {change !== null ? pctSigned.format(change) : '—'}
                </p>
              </>
            ) : (
              <p className="mt-3 font-mono text-sm text-neutral-400">—</p>
            )}
          </Link>
        )
      })}
    </div>
  )
}

function SectorBars({
  quotes,
  loading,
}: {
  quotes: Map<string, SnapshotQuote>
  loading: boolean
}) {
  if (loading) {
    return (
      <div className="rounded-lg border border-neutral-200 bg-white p-4">
        <ul className="space-y-3">
          {SECTORS.map((sector) => (
            <li key={sector.ticker} className="flex items-center gap-4">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-2 flex-1" />
              <Skeleton className="h-4 w-12" />
            </li>
          ))}
        </ul>
      </div>
    )
  }

  const rows = SECTORS.map((sector) => {
    const quote = quotes.get(sector.ticker)
    const change = dailyChange(quote)
    return {
      ticker: sector.ticker,
      label: sector.label,
      change: change ?? 0,
      hasData: change !== null,
    }
  }).sort((a, b) => b.change - a.change)

  const maxAbs = Math.max(
    0.0001,
    ...rows.map((r) => Math.abs(r.change)),
  )

  return (
    <div className="rounded-lg border border-neutral-200 bg-white p-4">
      <ul className="space-y-3">
        {rows.map((row) => {
          const ratio = Math.abs(row.change) / maxAbs
          const widthPct = `${ratio * 50}%`
          return (
            <li key={row.ticker} className="flex items-center gap-4">
              <span className="w-48 shrink-0 truncate text-sm text-neutral-700">
                {row.label}{' '}
                <span className="font-mono text-xs text-neutral-400">
                  ({row.ticker})
                </span>
              </span>

              <div className="relative h-2 flex-1 rounded-full bg-neutral-100">
                <div className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-neutral-300" />
                {row.hasData && row.change > 0 && (
                  <div
                    className="absolute left-1/2 top-0 h-full rounded-r-full bg-positive-600"
                    style={{ width: widthPct }}
                  />
                )}
                {row.hasData && row.change < 0 && (
                  <div
                    className="absolute right-1/2 top-0 h-full rounded-l-full bg-negative-600"
                    style={{ width: widthPct }}
                  />
                )}
              </div>

              <span
                className={cn(
                  'w-16 shrink-0 text-right font-mono text-sm',
                  changeColor(row.change),
                )}
              >
                {row.hasData ? pctSigned.format(row.change) : '—'}
              </span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function changeColor(value: number | null): string {
  if (value === null) return 'text-neutral-500'
  if (value > 0) return 'text-positive-600'
  if (value < 0) return 'text-negative-600'
  return 'text-neutral-500'
}
