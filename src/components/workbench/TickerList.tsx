import { SearchX } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import EmptyState from '@/components/shared/EmptyState'
import ErrorState from '@/components/shared/ErrorState'
import { Skeleton } from '@/components/ui/skeleton'
import { MassiveApiError } from '@/lib/api'
import { useTickers } from '@/lib/queries'
import TickerListRow from './TickerListRow'

type TickerListProps = {
  query: string
  selected: string | null
}

function RowSkeleton() {
  return (
    <div className="flex items-center gap-3 border-b border-l-2 border-b-neutral-100 border-l-transparent px-4 py-3">
      <Skeleton className="h-4 w-12" />
      <Skeleton className="h-4 w-40" />
    </div>
  )
}

export default function TickerList({ query, selected }: TickerListProps) {
  const [params, setParams] = useSearchParams()
  const {
    data,
    isLoading,
    error,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useTickers(query)

  const selectTicker = (ticker: string) => {
    const next = new URLSearchParams(params)
    next.set('selected', ticker)
    setParams(next, { replace: true })
  }

  if (isLoading) {
    return (
      <div className="flex flex-col">
        {Array.from({ length: 8 }).map((_, i) => (
          <RowSkeleton key={i} />
        ))}
      </div>
    )
  }

  if (error) {
    const isRateLimit =
      error instanceof MassiveApiError && error.status === 429
    return (
      <ErrorState
        title={
          isRateLimit
            ? 'Rate limited — wait a moment.'
            : "Couldn't load tickers."
        }
        description={
          isRateLimit
            ? 'The Massive API allows 5 requests per minute.'
            : 'Check your connection and try again.'
        }
        onRetry={() => refetch()}
      />
    )
  }

  const items = data?.pages.flatMap((page) => page.results) ?? []

  if (items.length === 0) {
    return (
      <EmptyState
        icon={SearchX}
        title={query ? `No matches for "${query}".` : 'No tickers available.'}
        description={
          query ? 'Try a ticker symbol or company name.' : undefined
        }
      />
    )
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <ul>
        {items.map((item) => (
          <li key={item.ticker}>
            <TickerListRow
              item={item}
              selected={selected === item.ticker}
              onSelect={selectTicker}
            />
          </li>
        ))}
      </ul>
      {hasNextPage && (
        <div className="flex justify-center p-4">
          <button
            type="button"
            onClick={() => fetchNextPage()}
            disabled={isFetchingNextPage}
            className="text-sm font-medium text-neutral-500 transition-colors hover:text-neutral-900 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isFetchingNextPage ? 'Loading…' : 'Load more'}
          </button>
        </div>
      )}
    </div>
  )
}
