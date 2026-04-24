import { Briefcase, Scale } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import SearchBar from '@/components/shared/SearchBar'
import { useCompare } from '@/lib/compare'
import { usePortfolio } from '@/store/portfolio'

export default function Header() {
  const location = useLocation()
  const inWorkbench = location.pathname.startsWith('/workbench')
  const positionCount = usePortfolio((s) => s.positions.length)
  const toggleDrawer = usePortfolio((s) => s.toggleDrawer)

  return (
    <header className="flex h-16 shrink-0 items-center gap-6 border-b border-neutral-200 bg-white px-6">
      <Link
        to="/"
        className="text-lg font-semibold tracking-tight text-neutral-900"
      >
        EquityPro
      </Link>

      {inWorkbench && (
        <>
          <div className="max-w-md flex-1">
            <SearchBar />
          </div>
          <CompareButton />
          <button
            type="button"
            onClick={toggleDrawer}
            className="inline-flex items-center gap-2 rounded-md border border-neutral-200 bg-white px-3 py-2 text-sm font-medium text-neutral-700 transition-colors hover:bg-neutral-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-600 focus-visible:ring-offset-2"
          >
            <Briefcase className="h-4 w-4" strokeWidth={1.75} />
            Portfolio
            {positionCount > 0 && (
              <span className="ml-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-neutral-900 px-2 text-xs text-white">
                {positionCount}
              </span>
            )}
          </button>
        </>
      )}
    </header>
  )
}

function CompareButton() {
  const { tickers } = useCompare()
  const toggleCompare = usePortfolio((s) => s.toggleCompare)

  return (
    <button
      type="button"
      onClick={toggleCompare}
      className="inline-flex items-center gap-2 rounded-md border border-neutral-200 bg-white px-3 py-2 text-sm font-medium text-neutral-700 transition-colors hover:bg-neutral-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-600 focus-visible:ring-offset-2"
    >
      <Scale className="h-4 w-4" strokeWidth={1.75} />
      Compare
      {tickers.length > 0 && (
        <span className="ml-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-neutral-900 px-2 text-xs text-white">
          {tickers.length}
        </span>
      )}
    </button>
  )
}
