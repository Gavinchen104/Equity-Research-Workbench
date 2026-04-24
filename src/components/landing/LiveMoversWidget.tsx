import { Link } from 'react-router-dom'
import { Skeleton } from '@/components/ui/skeleton'
import { pctSigned, usd } from '@/lib/format'
import { useMovers } from '@/lib/queries'
import { cn } from '@/lib/utils'
import type { SnapshotQuote } from '@/types/api'

type Direction = 'gainers' | 'losers'

export default function LiveMoversWidget() {
  return (
    <section className="mx-auto max-w-4xl px-8 pb-16">
      <div className="mb-6 flex items-baseline justify-between gap-4">
        <h2 className="text-2xl font-semibold tracking-tight text-neutral-900">
          Today's top movers
        </h2>
        <p className="text-xs uppercase tracking-wide text-neutral-500">
          Live from US markets
        </p>
      </div>

      <div className="grid grid-cols-2 gap-6">
        <MoversColumn direction="gainers" />
        <MoversColumn direction="losers" />
      </div>
    </section>
  )
}

function MoversColumn({ direction }: { direction: Direction }) {
  const { data, isLoading, error } = useMovers(direction)

  const heading = direction === 'gainers' ? 'Top gainers' : 'Top losers'
  const rows = data?.tickers?.slice(0, 5)

  return (
    <div className="overflow-hidden rounded-lg border border-neutral-200 bg-white">
      <div className="border-b border-neutral-200 bg-neutral-50 px-4 py-3">
        <h3 className="text-xs font-medium uppercase tracking-wide text-neutral-700">
          {heading}
        </h3>
      </div>

      {isLoading && (
        <ul>
          {Array.from({ length: 5 }).map((_, i) => (
            <li
              key={i}
              className="flex items-center justify-between gap-3 border-b border-neutral-100 px-4 py-3 last:border-b-0"
            >
              <Skeleton className="h-4 w-12" />
              <div className="flex items-center gap-4">
                <Skeleton className="h-4 w-16" />
                <Skeleton className="h-4 w-12" />
              </div>
            </li>
          ))}
        </ul>
      )}

      {error && (
        <p className="px-4 py-6 text-sm text-neutral-500">
          Couldn't load {direction}. Try again in a moment.
        </p>
      )}

      {rows && rows.length === 0 && (
        <p className="px-4 py-6 text-sm text-neutral-500">
          No {direction} reported right now.
        </p>
      )}

      {rows && rows.length > 0 && (
        <ul>
          {rows.map((row) => (
            <MoverRow key={row.ticker} row={row} />
          ))}
        </ul>
      )}
    </div>
  )
}

function MoverRow({ row }: { row: SnapshotQuote }) {
  return (
    <li>
      <Link
        to={`/workbench?selected=${row.ticker}`}
        className="flex items-center justify-between gap-3 border-b border-neutral-100 px-4 py-3 transition-colors last:border-b-0 hover:bg-neutral-50"
      >
        <span className="font-mono text-sm font-medium text-neutral-900">
          {row.ticker}
        </span>
        <div className="flex items-center gap-4">
          <span className="font-mono text-sm text-neutral-700">
            {usd.format(row.day.c)}
          </span>
          <span
            className={cn(
              'w-16 shrink-0 text-right font-mono text-sm',
              row.todaysChangePerc > 0
                ? 'text-positive-600'
                : row.todaysChangePerc < 0
                  ? 'text-negative-600'
                  : 'text-neutral-500',
            )}
          >
            {pctSigned.format(row.todaysChangePerc / 100)}
          </span>
        </div>
      </Link>
    </li>
  )
}
