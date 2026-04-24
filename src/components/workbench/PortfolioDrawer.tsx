import { RefreshCw } from 'lucide-react'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import AddPositionForm from '@/components/workbench/AddPositionForm'
import PortfolioRow from '@/components/workbench/PortfolioRow'
import PortfolioTotals from '@/components/workbench/PortfolioTotals'
import { MassiveApiError } from '@/lib/api'
import { usePortfolioSnapshot } from '@/lib/queries'
import { usePortfolio } from '@/store/portfolio'

export default function PortfolioDrawer() {
  const drawerOpen = usePortfolio((s) => s.drawerOpen)
  const closeDrawer = usePortfolio((s) => s.closeDrawer)
  const positions = usePortfolio((s) => s.positions)
  const addFormTicker = usePortfolio((s) => s.addFormTicker)

  const tickers = positions.map((p) => p.ticker)
  const { data, isLoading, error, refetch, isFetching } =
    usePortfolioSnapshot(tickers, drawerOpen)

  const priceByTicker = new Map<string, number>()
  const changeByTicker = new Map<string, number>()
  if (data) {
    for (const t of data.tickers) {
      priceByTicker.set(t.ticker, t.day.c)
      changeByTicker.set(t.ticker, t.todaysChange)
    }
  }

  const isRateLimited = error instanceof MassiveApiError && error.status === 429

  return (
    <Sheet
      open={drawerOpen}
      onOpenChange={(open) => {
        if (!open) closeDrawer()
      }}
    >
      <SheetContent
        side="right"
        className="flex w-[480px] max-w-full flex-col gap-0 p-0 sm:max-w-[480px]"
      >
        <SheetHeader className="border-b border-neutral-200 px-6 py-4">
          <SheetTitle className="text-base font-semibold text-neutral-900">
            Portfolio
          </SheetTitle>
          <SheetDescription className="sr-only">
            Your tracked positions with live market value and P&amp;L.
          </SheetDescription>
        </SheetHeader>

        <div className="flex flex-1 flex-col overflow-hidden">
          {positions.length > 0 && (
            <PortfolioTotals
              positions={positions}
              priceByTicker={priceByTicker}
              changeByTicker={changeByTicker}
              isLoading={isLoading}
            />
          )}

          {addFormTicker && <AddPositionForm ticker={addFormTicker} />}

          {error && positions.length > 0 && (
            <div className="flex items-center justify-between border-b border-neutral-200 bg-negative-50 px-6 py-3 text-sm text-negative-600">
              <span>
                {isRateLimited
                  ? 'Rate limited — prices will refresh shortly.'
                  : "Couldn't load prices."}
              </span>
              <button
                type="button"
                onClick={() => refetch()}
                disabled={isFetching}
                className="inline-flex items-center gap-1 text-xs font-medium hover:underline disabled:opacity-50"
              >
                <RefreshCw className="h-3 w-3" />
                Retry
              </button>
            </div>
          )}

          {positions.length > 0 && (
            <ul className="flex-1 overflow-y-auto">
              {positions.map((p) => (
                <li key={p.ticker}>
                  <PortfolioRow
                    position={p}
                    price={priceByTicker.get(p.ticker)}
                    todaysChange={changeByTicker.get(p.ticker)}
                    isLoadingPrice={isLoading}
                  />
                </li>
              ))}
            </ul>
          )}

          {positions.length === 0 && !addFormTicker && (
            <div className="flex flex-1 items-center justify-center px-8 py-16 text-center">
              <p className="max-w-sm text-sm text-neutral-500">
                Your portfolio is empty. Add an equity from the list to start
                tracking positions.
              </p>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
