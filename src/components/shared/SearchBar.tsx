import { Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'

export default function SearchBar() {
  const [params, setParams] = useSearchParams()
  const urlQuery = params.get('q') ?? ''
  const [local, setLocal] = useState(urlQuery)
  const [lastSyncedUrl, setLastSyncedUrl] = useState(urlQuery)

  // URL → local: back/forward navigation should move the cursor too.
  // React-endorsed "store info from previous renders" pattern — avoids the
  // setState-in-effect anti-pattern.
  if (urlQuery !== lastSyncedUrl) {
    setLastSyncedUrl(urlQuery)
    setLocal(urlQuery)
  }

  // Local → URL: debounce so typing doesn't spam history
  useEffect(() => {
    if (local === urlQuery) return
    const timer = setTimeout(() => {
      const next = new URLSearchParams(params)
      if (local) next.set('q', local)
      else next.delete('q')
      setParams(next, { replace: true })
    }, 300)
    return () => clearTimeout(timer)
  }, [local, urlQuery, params, setParams])

  return (
    <div className="relative">
      <Search
        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400"
        strokeWidth={1.75}
        aria-hidden
      />
      <input
        type="search"
        value={local}
        onChange={(e) => setLocal(e.target.value)}
        placeholder="Search tickers or companies"
        className="w-full rounded-md border border-neutral-200 bg-white py-2 pl-8 pr-4 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-accent-600 focus:outline-none focus:ring-2 focus:ring-accent-600/20"
      />
    </div>
  )
}
