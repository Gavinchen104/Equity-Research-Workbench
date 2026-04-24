import { X } from 'lucide-react'
import { compact, pctSigned, usd, usdSigned } from '@/lib/format'
import { usePortfolioSnapshot, useTickerDetails } from '@/lib/queries'
import { cn } from '@/lib/utils'
import type { SnapshotQuote, TickerDetail } from '@/types/api'

type Props = {
  tickers: string[]
  onRemove: (ticker: string) => void
}

type ColumnData = {
  ticker: string
  detail: TickerDetail | undefined
  snapshot: SnapshotQuote | undefined
  isLoading: boolean
}

type Row = {
  label: string
  render: (col: ColumnData) => React.ReactNode
  mono?: boolean
  colored?: (col: ColumnData) => string
}

function changeClass(value: number | undefined) {
  if (value === undefined) return 'text-neutral-400'
  if (value > 0) return 'text-positive-600'
  if (value < 0) return 'text-negative-600'
  return 'text-neutral-700'
}

const ROWS: Row[] = [
  {
    label: 'Price',
    mono: true,
    render: ({ snapshot }) =>
      snapshot ? usd.format(snapshot.day.c) : '—',
  },
  {
    label: 'Today',
    mono: true,
    colored: ({ snapshot }) => changeClass(snapshot?.todaysChange),
    render: ({ snapshot }) =>
      snapshot
        ? `${usdSigned.format(snapshot.todaysChange)} (${pctSigned.format(snapshot.todaysChangePerc / 100)})`
        : '—',
  },
  {
    label: 'Market Cap',
    mono: true,
    render: ({ detail }) =>
      detail?.market_cap ? compact.format(detail.market_cap) : '—',
  },
  {
    label: "Day's Range",
    mono: true,
    render: ({ snapshot }) =>
      snapshot
        ? `${usd.format(snapshot.day.l)} – ${usd.format(snapshot.day.h)}`
        : '—',
  },
  {
    label: 'Sector',
    render: ({ detail }) => detail?.sic_description ?? '—',
  },
  {
    label: 'Employees',
    mono: true,
    render: ({ detail }) =>
      detail?.total_employees ? compact.format(detail.total_employees) : '—',
  },
  {
    label: 'Listed',
    mono: true,
    render: ({ detail }) =>
      detail?.list_date ? detail.list_date.slice(0, 4) : '—',
  },
]

export default function CompareTable({ tickers, onRemove }: Props) {
  // One batched snapshot call for all columns — the endpoint takes a CSV list,
  // so N tickers cost 1 request instead of N (§5 rate-limit strategy).
  const snapshot = usePortfolioSnapshot(tickers, tickers.length > 0)
  const snapshotByTicker = new Map<string, SnapshotQuote>()
  for (const q of snapshot.data?.tickers ?? []) snapshotByTicker.set(q.ticker, q)

  const detailResults = useTickerDetails(tickers)

  const columns: ColumnData[] = tickers.map((ticker, i) => ({
    ticker,
    detail: detailResults[i]?.data?.results,
    snapshot: snapshotByTicker.get(ticker),
    isLoading: (detailResults[i]?.isLoading ?? false) || snapshot.isLoading,
  }))

  return (
    <div className="overflow-x-auto rounded-lg border border-neutral-200 bg-white">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="border-b border-neutral-200">
            <th className="w-40 px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-neutral-500">
              Metric
            </th>
            {columns.map((col) => (
              <th
                key={col.ticker}
                className="min-w-40 px-4 py-3 text-left"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-mono text-base font-semibold text-neutral-900">
                      {col.ticker}
                    </div>
                    <div className="truncate text-xs text-neutral-500">
                      {col.detail?.name ?? '—'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemove(col.ticker)}
                    aria-label={`Remove ${col.ticker}`}
                    className="shrink-0 rounded p-1 text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-neutral-900"
                  >
                    <X className="h-4 w-4" strokeWidth={1.75} />
                  </button>
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ROWS.map((row, i) => (
            <tr
              key={row.label}
              className={cn(
                i !== 0 && 'border-t border-neutral-100',
              )}
            >
              <th
                scope="row"
                className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-neutral-500"
              >
                {row.label}
              </th>
              {columns.map((col) => (
                <td
                  key={col.ticker}
                  className={cn(
                    'px-4 py-3 align-top text-sm text-neutral-900',
                    row.mono && 'font-mono',
                    row.colored?.(col),
                  )}
                >
                  {row.render(col)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
