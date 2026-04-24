import { Scale } from 'lucide-react'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import CompareTable from '@/components/workbench/CompareTable'
import CompareTickerInput from '@/components/workbench/CompareTickerInput'
import { MAX_COMPARE, useCompare } from '@/lib/compare'
import { usePortfolio } from '@/store/portfolio'

export default function CompareDrawer() {
  const compareOpen = usePortfolio((s) => s.compareOpen)
  const closeCompare = usePortfolio((s) => s.closeCompare)
  const { tickers, add, remove, atLimit } = useCompare()

  return (
    <Sheet
      open={compareOpen}
      onOpenChange={(open) => {
        if (!open) closeCompare()
      }}
    >
      <SheetContent
        side="right"
        className="flex w-[760px] max-w-full flex-col gap-0 p-0 sm:max-w-[760px]"
      >
        <SheetHeader className="border-b border-neutral-200 px-6 py-4">
          <SheetTitle className="text-base font-semibold text-neutral-900">
            Compare
          </SheetTitle>
          <SheetDescription className="sr-only">
            Side-by-side comparison of up to {MAX_COMPARE} tickers.
          </SheetDescription>
        </SheetHeader>

        <div className="flex flex-1 flex-col gap-4 overflow-hidden px-6 py-4">
          <div className="flex items-center justify-between gap-4">
            <p className="text-sm text-neutral-500">
              {tickers.length === 0
                ? 'Add tickers from the detail panel, or type one here.'
                : `${tickers.length} of ${MAX_COMPARE}`}
            </p>
            <CompareTickerInput
              onAdd={add}
              disabled={atLimit}
              disabledReason={`Remove one to add another (max ${MAX_COMPARE}).`}
            />
          </div>

          <div className="flex-1 overflow-auto">
            {tickers.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-neutral-200 bg-neutral-50 px-8 py-12 text-center">
                <Scale
                  className="h-8 w-8 text-neutral-300"
                  strokeWidth={1.5}
                  aria-hidden
                />
                <p className="max-w-sm text-sm text-neutral-500">
                  Your compare basket is empty. Pick up to {MAX_COMPARE} tickers to see price, market cap, sector, and more side by side.
                </p>
              </div>
            ) : (
              <CompareTable tickers={tickers} onRemove={remove} />
            )}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}
