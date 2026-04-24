import { useSearchParams } from 'react-router-dom'
import { Skeleton } from '@/components/ui/skeleton'
import { useRelatedCompanies } from '@/lib/queries'

type Props = {
  ticker: string
}

export default function RelatedCompanies({ ticker }: Props) {
  const [params, setParams] = useSearchParams()
  const { data, isLoading, error } = useRelatedCompanies(ticker)

  // Hide entirely on error — this is context, not core. Rate-limit / 404
  // shouldn't clutter the detail panel.
  if (error) return null

  const related = data?.results ?? []
  const visible = related.slice(0, 6)

  if (!isLoading && visible.length === 0) return null

  const select = (next: string) => {
    const qs = new URLSearchParams(params)
    qs.set('selected', next)
    setParams(qs, { replace: true })
  }

  return (
    <section className="mt-8">
      <h3 className="text-sm font-medium uppercase tracking-wide text-neutral-500">
        Related companies
      </h3>
      <div className="mt-3 flex flex-wrap gap-2">
        {isLoading
          ? Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-7 w-16" />
            ))
          : visible.map((r) => (
              <button
                key={r.ticker}
                type="button"
                onClick={() => select(r.ticker)}
                className="inline-flex items-center rounded-md border border-neutral-200 bg-white px-3 py-1 font-mono text-sm font-medium text-neutral-900 transition-colors hover:border-accent-600 hover:bg-accent-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-600"
              >
                {r.ticker}
              </button>
            ))}
      </div>
    </section>
  )
}
