import { Check, Pencil, Trash2, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { pctSigned, usd, usdSigned } from '@/lib/format'
import { cn } from '@/lib/utils'
import { positionPnL, usePortfolio, type Position } from '@/store/portfolio'

type Props = {
  position: Position
  price: number | undefined
  todaysChange: number | undefined
  isLoadingPrice?: boolean
}

function pnlColor(value: number) {
  if (value > 0) return 'text-positive-600'
  if (value < 0) return 'text-negative-600'
  return 'text-neutral-700'
}

export default function PortfolioRow({
  position,
  price,
  todaysChange,
  isLoadingPrice,
}: Props) {
  const [isEditing, setIsEditing] = useState(false)
  const [sharesInput, setSharesInput] = useState(position.shares.toString())
  const [costInput, setCostInput] = useState(position.costBasis.toString())
  const editPosition = usePortfolio((s) => s.editPosition)
  const removePosition = usePortfolio((s) => s.removePosition)
  const addPosition = usePortfolio((s) => s.addPosition)

  const priceKnown = price !== undefined
  const { marketValue, pnl, pnlPct } = priceKnown
    ? positionPnL(position, price)
    : { marketValue: 0, pnl: 0, pnlPct: 0 }

  const canSave = Number(sharesInput) > 0 && Number(costInput) > 0

  function handleSave(e: FormEvent) {
    e.preventDefault()
    if (!canSave) return
    editPosition(position.ticker, Number(sharesInput), Number(costInput))
    setIsEditing(false)
  }

  function handleCancel() {
    setSharesInput(position.shares.toString())
    setCostInput(position.costBasis.toString())
    setIsEditing(false)
  }

  function handleRemove() {
    const snapshot = { ...position }
    removePosition(position.ticker)
    toast.success(`Removed ${position.ticker}`, {
      duration: 4000,
      action: {
        label: 'Undo',
        onClick: () => {
          addPosition({
            ticker: snapshot.ticker,
            shares: snapshot.shares,
            costBasis: snapshot.costBasis,
          })
        },
      },
    })
  }

  if (isEditing) {
    return (
      <form
        onSubmit={handleSave}
        className="border-b border-neutral-100 bg-neutral-50 px-6 py-3"
      >
        <div className="flex items-center gap-2">
          <span className="min-w-[4ch] font-mono text-sm font-medium text-neutral-900">
            {position.ticker}
          </span>
          <Input
            type="number"
            step="any"
            min="0"
            value={sharesInput}
            onChange={(e) => setSharesInput(e.target.value)}
            placeholder="Shares"
            className="h-8 text-sm"
            autoFocus
          />
          <Input
            type="number"
            step="any"
            min="0"
            value={costInput}
            onChange={(e) => setCostInput(e.target.value)}
            placeholder="Cost"
            className="h-8 text-sm"
          />
          <Button
            type="submit"
            size="icon"
            disabled={!canSave}
            className="h-8 w-8 shrink-0"
            aria-label="Save"
          >
            <Check className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            onClick={handleCancel}
            className="h-8 w-8 shrink-0"
            aria-label="Cancel"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </form>
    )
  }

  return (
    <div className="group relative border-b border-neutral-100 px-6 py-3 transition-colors hover:bg-neutral-50">
      <div className="flex items-baseline justify-between">
        <span className="font-mono text-sm font-medium text-neutral-900">
          {position.ticker}
        </span>
        <span className="font-mono text-sm font-medium text-neutral-900">
          {isLoadingPrice ? (
            <Skeleton className="h-4 w-20" />
          ) : priceKnown ? (
            usd.format(marketValue)
          ) : (
            '—'
          )}
        </span>
      </div>
      <div className="mt-1 flex items-baseline justify-between text-xs">
        <span className="text-neutral-500">
          <span className="font-mono">{position.shares}</span> sh · avg{' '}
          <span className="font-mono">{usd.format(position.costBasis)}</span>
        </span>
        <span className={cn('font-mono', pnlColor(pnl))}>
          {isLoadingPrice ? (
            <Skeleton className="h-3 w-28" />
          ) : priceKnown ? (
            <>
              {usdSigned.format(pnl)} · {pctSigned.format(pnlPct)}
            </>
          ) : null}
        </span>
      </div>
      {priceKnown && todaysChange !== undefined && (
        <div className="mt-0.5 text-xs text-neutral-500">
          Today{' '}
          <span
            className={cn(
              'font-mono',
              pnlColor(todaysChange * position.shares),
            )}
          >
            {usdSigned.format(todaysChange * position.shares)}
          </span>
        </div>
      )}
      <div className="absolute right-3 top-3 flex gap-1 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
        <button
          type="button"
          onClick={() => setIsEditing(true)}
          className="rounded p-1 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-900"
          aria-label={`Edit ${position.ticker}`}
        >
          <Pencil className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={handleRemove}
          className="rounded p-1 text-neutral-400 hover:bg-neutral-100 hover:text-negative-600"
          aria-label={`Remove ${position.ticker}`}
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  )
}
