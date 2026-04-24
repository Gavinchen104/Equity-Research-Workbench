import { useMovers } from '@/lib/queries'
import { pct, usd } from '@/lib/format'

function App() {
  const { data, isLoading, error } = useMovers('gainers')

  return (
    <main className="min-h-screen bg-neutral-50 p-8">
      <header className="mb-8">
        <h1 className="text-4xl font-semibold text-neutral-900">
          Equity Research Workbench
        </h1>
        <p className="mt-2 text-base text-neutral-600">
          Phase 3 sanity check — top gainers via the Massive proxy.
        </p>
      </header>

      {isLoading && (
        <p className="text-sm text-neutral-500">Loading top gainers…</p>
      )}

      {error && (
        <p className="text-sm text-negative-600">
          {error instanceof Error ? error.message : 'Request failed.'}
        </p>
      )}

      {data && (
        <ul className="max-w-md divide-y divide-neutral-200 rounded-lg border border-neutral-200 bg-white">
          {data.tickers.slice(0, 5).map((t) => (
            <li
              key={t.ticker}
              className="flex items-center justify-between px-4 py-3"
            >
              <span className="font-mono text-sm text-neutral-900">
                {t.ticker}
              </span>
              <div className="flex items-center gap-4">
                <span className="font-mono text-sm text-neutral-900">
                  {usd.format(t.day.c)}
                </span>
                <span
                  className={`font-mono text-sm ${
                    t.todaysChangePerc >= 0
                      ? 'text-positive-600'
                      : 'text-negative-600'
                  }`}
                >
                  {pct.format(t.todaysChangePerc / 100)}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}

export default App
