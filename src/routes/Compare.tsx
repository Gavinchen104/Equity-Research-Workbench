import { Scale } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import CompareTable from '@/components/compare/CompareTable'
import CompareTickerInput from '@/components/compare/CompareTickerInput'
import EmptyState from '@/components/shared/EmptyState'
import Header from '@/components/shared/Header'

const MAX_TICKERS = 4

function parse(raw: string | null): string[] {
  if (!raw) return []
  const seen = new Set<string>()
  const out: string[] = []
  for (const part of raw.split(',')) {
    const t = part.trim().toUpperCase()
    if (!t || seen.has(t)) continue
    seen.add(t)
    out.push(t)
  }
  return out
}

export default function Compare() {
  const [params, setParams] = useSearchParams()
  const tickers = parse(params.get('tickers'))

  const setTickers = (next: string[]) => {
    const qs = new URLSearchParams(params)
    if (next.length === 0) qs.delete('tickers')
    else qs.set('tickers', next.join(','))
    setParams(qs, { replace: true })
  }

  const add = (ticker: string) => {
    if (tickers.includes(ticker)) return
    if (tickers.length >= MAX_TICKERS) return
    setTickers([...tickers, ticker])
  }

  const remove = (ticker: string) => {
    setTickers(tickers.filter((t) => t !== ticker))
  }

  const atLimit = tickers.length >= MAX_TICKERS

  return (
    <div className="flex min-h-screen flex-col bg-neutral-50">
      <Header />
      <main className="flex-1">
        <div className="mx-auto max-w-6xl px-8 py-10">
          <div className="flex items-end justify-between gap-6">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-neutral-900">
                Compare
              </h1>
              <p className="mt-1 text-sm text-neutral-500">
                Up to {MAX_TICKERS} tickers, side by side.
              </p>
            </div>
            <CompareTickerInput
              onAdd={add}
              disabled={atLimit}
              disabledReason={`Remove one to add another (max ${MAX_TICKERS}).`}
            />
          </div>

          <div className="mt-8">
            {tickers.length === 0 ? (
              <EmptyState
                icon={Scale}
                title="Add two or more tickers to start comparing."
                description="Type a symbol above and press Enter."
              />
            ) : (
              <CompareTable tickers={tickers} onRemove={remove} />
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
