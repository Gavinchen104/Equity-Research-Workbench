import { Skeleton } from '@/components/ui/skeleton'
import { pctSigned, usd, usdSigned } from '@/lib/format'
import { cn } from '@/lib/utils'
import { portfolioPnL, type Position } from '@/store/portfolio'

type Props = {
  positions: Position[]
  priceByTicker: Map<string, number>
  changeByTicker: Map<string, number>
  isLoading?: boolean
}

function pnlColor(value: number) {
  if (value > 0) return 'text-positive-600'
  if (value < 0) return 'text-negative-600'
  return 'text-neutral-700'
}

export default function PortfolioTotals({
  positions,
  priceByTicker,
  changeByTicker,
  isLoading,
}: Props) {
  const { marketValue, pnl, pnlPct } = portfolioPnL(positions, priceByTicker)
  const totalCost = positions.reduce((sum, p) => sum + p.shares * p.costBasis, 0)

  let todaysChange = 0
  for (const p of positions) {
    const change = changeByTicker.get(p.ticker)
    if (change !== undefined) todaysChange += p.shares * change
  }

  const priceKnown = priceByTicker.size > 0

  return (
    <div className="border-b border-neutral-200 bg-white px-6 py-4">
      <div className="text-xs uppercase tracking-wide text-neutral-500">
        Market value
      </div>
      <div className="mt-1 font-mono text-2xl font-semibold text-neutral-900">
        {priceKnown ? (
          usd.format(marketValue)
        ) : isLoading ? (
          <Skeleton className="h-8 w-40" />
        ) : (
          <span className="text-neutral-400">—</span>
        )}
      </div>
      <div className={cn('mt-1 font-mono text-sm', pnlColor(pnl))}>
        {priceKnown ? (
          <>
            <span>{usdSigned.format(pnl)}</span>
            <span className="ml-3">{pctSigned.format(pnlPct)}</span>
          </>
        ) : isLoading ? (
          <Skeleton className="h-4 w-32" />
        ) : null}
      </div>

      <dl className="mt-4 space-y-2 border-t border-neutral-200 pt-3 text-sm">
        <div className="flex justify-between">
          <dt className="text-neutral-500">Cost basis</dt>
          <dd className="font-mono text-neutral-900">{usd.format(totalCost)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-neutral-500">Today</dt>
          <dd className={cn('font-mono', pnlColor(todaysChange))}>
            {priceKnown ? (
              usdSigned.format(todaysChange)
            ) : isLoading ? (
              <Skeleton className="h-4 w-20" />
            ) : (
              <span className="text-neutral-400">—</span>
            )}
          </dd>
        </div>
      </dl>
    </div>
  )
}
