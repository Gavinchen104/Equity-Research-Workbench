import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { usd } from '@/lib/format'
import { usePortfolio } from '@/store/portfolio'

type Props = {
  ticker: string
}

export default function AddPositionForm({ ticker }: Props) {
  const [shares, setShares] = useState('')
  const [costBasis, setCostBasis] = useState('')
  const addPosition = usePortfolio((s) => s.addPosition)
  const dismissAddForm = usePortfolio((s) => s.dismissAddForm)

  const canSubmit = Number(shares) > 0 && Number(costBasis) > 0

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!canSubmit) return
    const result = addPosition({
      ticker,
      shares: Number(shares),
      costBasis: Number(costBasis),
    })
    if (result.merged) {
      toast.success(`Merged into ${ticker}`, {
        description: `${result.shares} shares at avg cost ${usd.format(result.costBasis)}.`,
      })
    } else {
      toast.success(`Added ${ticker}`)
    }
    dismissAddForm()
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="border-b border-neutral-200 bg-accent-50 px-6 py-4"
    >
      <div className="flex items-center justify-between">
        <div className="text-xs font-medium uppercase tracking-wide text-accent-700">
          Add <span className="font-mono">{ticker}</span>
        </div>
        <button
          type="button"
          onClick={dismissAddForm}
          className="text-xs text-neutral-600 hover:text-neutral-900"
        >
          Cancel
        </button>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <label className="block">
          <span className="text-xs text-neutral-600">Shares</span>
          <Input
            type="number"
            step="any"
            min="0"
            value={shares}
            onChange={(e) => setShares(e.target.value)}
            placeholder="0"
            className="mt-1 h-9"
            autoFocus
          />
        </label>
        <label className="block">
          <span className="text-xs text-neutral-600">Cost / share</span>
          <Input
            type="number"
            step="any"
            min="0"
            value={costBasis}
            onChange={(e) => setCostBasis(e.target.value)}
            placeholder="0.00"
            className="mt-1 h-9"
          />
        </label>
      </div>
      <div className="mt-3 flex justify-end">
        <Button type="submit" size="sm" disabled={!canSubmit}>
          Add to portfolio
        </Button>
      </div>
    </form>
  )
}
