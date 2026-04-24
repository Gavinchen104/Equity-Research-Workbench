import { Check, MousePointerClick, Plus, Scale, SearchX } from 'lucide-react'
import EmptyState from '@/components/shared/EmptyState'
import ErrorState from '@/components/shared/ErrorState'
import { Skeleton } from '@/components/ui/skeleton'
import { MassiveApiError } from '@/lib/api'
import { useCompare } from '@/lib/compare'
import { compact, pctSigned, usd, usdSigned } from '@/lib/format'
import { useTickerDetail, useTickerSnapshot } from '@/lib/queries'
import { cn } from '@/lib/utils'
import { usePortfolio } from '@/store/portfolio'
import BackgroundSection from './BackgroundSection'
import RelatedCompanies from './RelatedCompanies'
import StatGrid, { type Stat } from './StatGrid'

type TickerDetailProps = {
  ticker: string | null
}

export default function TickerDetail({ ticker }: TickerDetailProps) {
  const requestAddPosition = usePortfolio((s) => s.requestAddPosition)
  const openCompare = usePortfolio((s) => s.openCompare)
  const compare = useCompare()
  const detailQuery = useTickerDetail(ticker ?? undefined)
  const snapshotQuery = useTickerSnapshot(ticker ?? undefined)

  if (!ticker) {
    return (
      <EmptyState
        icon={MousePointerClick}
        title="Select an equity to see its details."
      />
    )
  }

  if (detailQuery.isLoading) {
    return <DetailSkeleton />
  }

  if (detailQuery.error) {
    const err = detailQuery.error
    const isRateLimit = err instanceof MassiveApiError && err.status === 429
    const isNotFound = err instanceof MassiveApiError && err.status === 404

    if (isNotFound) {
      return (
        <EmptyState
          icon={SearchX}
          title={`No details for "${ticker}".`}
          description="This ticker may be delisted or not in Massive's reference database."
        />
      )
    }

    return (
      <ErrorState
        title={
          isRateLimit
            ? 'Rate limited — wait a moment.'
            : "Couldn't load this right now."
        }
        description={
          isRateLimit
            ? 'The Massive API allows 5 requests per minute.'
            : 'Try again, or pick a different ticker.'
        }
        onRetry={() => detailQuery.refetch()}
      />
    )
  }

  const detail = detailQuery.data?.results
  if (!detail) {
    // Polygon sometimes returns 200 with no `results` field for unindexed tickers
    // (recent IPOs, some OTCs, symbols from the movers feed that aren't in /reference).
    return (
      <EmptyState
        icon={SearchX}
        title={`No details for "${ticker}".`}
        description="This ticker may be delisted or not in Massive's reference database."
      />
    )
  }

  const snapshot = snapshotQuery.data?.tickers?.[0]
  const snapshotLoading = snapshotQuery.isLoading

  const stats: Stat[] = [
    {
      label: 'Market Cap',
      value: detail.market_cap ? compact.format(detail.market_cap) : '—',
    },
    {
      label: 'Volume',
      value: snapshot ? compact.format(snapshot.day.v) : '—',
    },
    {
      label: "Day's Range",
      value: snapshot
        ? `${usd.format(snapshot.day.l)} – ${usd.format(snapshot.day.h)}`
        : '—',
    },
    {
      label: 'Prev Close',
      value: snapshot ? usd.format(snapshot.prevDay.c) : '—',
    },
    {
      label: 'Open',
      value: snapshot ? usd.format(snapshot.day.o) : '—',
    },
    {
      label: 'Listed',
      value: detail.list_date ?? '—',
    },
  ]

  return (
    <article className="mx-auto max-w-3xl p-8">
      <header className="flex items-start justify-between gap-6">
        <div className="min-w-0">
          <h2 className="font-mono text-2xl font-semibold text-neutral-900">
            {detail.ticker}
          </h2>
          <p className="mt-1 truncate text-base text-neutral-600">
            {detail.name}
          </p>
          <p className="mt-2 text-xs uppercase tracking-wide text-neutral-500">
            {detail.primary_exchange} · {detail.sic_description ?? 'Common stock'}
          </p>
        </div>

        <div className="shrink-0 text-right">
          {snapshotLoading ? (
            <>
              <Skeleton className="ml-auto h-8 w-28" />
              <Skeleton className="ml-auto mt-2 h-4 w-24" />
            </>
          ) : snapshot ? (
            <>
              <p className="font-mono text-2xl font-semibold text-neutral-900">
                {usd.format(snapshot.day.c)}
              </p>
              <p
                className={cn(
                  'mt-1 font-mono text-sm',
                  snapshot.todaysChange > 0
                    ? 'text-positive-600'
                    : snapshot.todaysChange < 0
                      ? 'text-negative-600'
                      : 'text-neutral-700',
                )}
              >
                {usdSigned.format(snapshot.todaysChange)}{' '}
                ({pctSigned.format(snapshot.todaysChangePerc / 100)})
              </p>
            </>
          ) : (
            <p className="text-sm text-neutral-400">Price unavailable</p>
          )}
        </div>
      </header>

      <StatGrid stats={stats} />

      {detail.description && (
        <section className="mt-8">
          <h3 className="text-sm font-medium uppercase tracking-wide text-neutral-500">
            About
          </h3>
          <p className="mt-3 max-w-prose text-sm leading-6 text-neutral-700">
            {detail.description}
          </p>
        </section>
      )}

      <BackgroundSection detail={detail} />

      <RelatedCompanies ticker={detail.ticker} />

      <div className="mt-8 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => requestAddPosition(detail.ticker)}
          className="inline-flex items-center gap-2 rounded-md bg-accent-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-accent-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-600 focus-visible:ring-offset-2"
        >
          <Plus className="h-4 w-4" strokeWidth={1.75} />
          Add {detail.ticker} to portfolio
        </button>
        <CompareToggle
          ticker={detail.ticker}
          inBasket={compare.has(detail.ticker)}
          onToggle={() => {
            compare.toggle(detail.ticker)
            // Opening the drawer on add gives immediate context; we don't
            // close it on remove — the user may be pruning the basket.
            if (!compare.has(detail.ticker)) openCompare()
          }}
        />
      </div>
    </article>
  )
}

function CompareToggle({
  ticker,
  inBasket,
  onToggle,
}: {
  ticker: string
  inBasket: boolean
  onToggle: () => void
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={inBasket}
      className={cn(
        'inline-flex items-center gap-2 rounded-md border px-4 py-2 text-sm font-medium shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-600 focus-visible:ring-offset-2',
        inBasket
          ? 'border-accent-600 bg-accent-50 text-accent-700 hover:bg-accent-100'
          : 'border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50',
      )}
    >
      {inBasket ? (
        <Check className="h-4 w-4" strokeWidth={1.75} />
      ) : (
        <Scale className="h-4 w-4" strokeWidth={1.75} />
      )}
      {inBasket ? `In compare` : `Add ${ticker} to compare`}
    </button>
  )
}

function DetailSkeleton() {
  return (
    <div className="mx-auto max-w-3xl p-8">
      <div className="flex items-start justify-between gap-6">
        <div className="min-w-0 flex-1">
          <Skeleton className="h-8 w-24" />
          <Skeleton className="mt-2 h-5 w-48" />
          <Skeleton className="mt-2 h-3 w-32" />
        </div>
        <div className="shrink-0">
          <Skeleton className="ml-auto h-8 w-28" />
          <Skeleton className="ml-auto mt-2 h-4 w-24" />
        </div>
      </div>
      <div className="mt-8 grid grid-cols-3 gap-x-8 gap-y-6 border-y border-neutral-200 py-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i}>
            <Skeleton className="h-3 w-16" />
            <Skeleton className="mt-2 h-5 w-20" />
          </div>
        ))}
      </div>
      <div className="mt-8 space-y-2">
        <Skeleton className="h-3 w-12" />
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-4/5" />
        <Skeleton className="h-3 w-3/4" />
      </div>
    </div>
  )
}
