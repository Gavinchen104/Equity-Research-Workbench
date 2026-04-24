import { Briefcase, Scale } from 'lucide-react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { usePortfolio } from '@/store/portfolio'
import SearchBar from '@/components/shared/SearchBar'
import { cn } from '@/lib/utils'

export default function Header() {
  const location = useLocation()
  const inWorkbench = location.pathname.startsWith('/workbench')
  const isLanding = location.pathname === '/'
  const positionCount = usePortfolio((s) => s.positions.length)
  const toggleDrawer = usePortfolio((s) => s.toggleDrawer)

  return (
    <header className="flex h-16 shrink-0 items-center gap-6 border-b border-neutral-200 bg-white px-6">
      <Link
        to="/"
        className="text-lg font-semibold tracking-tight text-neutral-900"
      >
        Equity Research Workbench
      </Link>

      {!isLanding && (
        <nav className="flex items-center gap-1">
          <NavLink
            to="/workbench"
            className={({ isActive }) =>
              cn(
                'rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-neutral-100 text-neutral-900'
                  : 'text-neutral-500 hover:text-neutral-900',
              )
            }
          >
            Workbench
          </NavLink>
          <NavLink
            to="/compare"
            className={({ isActive }) =>
              cn(
                'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-neutral-100 text-neutral-900'
                  : 'text-neutral-500 hover:text-neutral-900',
              )
            }
          >
            <Scale className="h-4 w-4" strokeWidth={1.75} />
            Compare
          </NavLink>
        </nav>
      )}

      {inWorkbench && (
        <>
          <div className="max-w-md flex-1">
            <SearchBar />
          </div>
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
