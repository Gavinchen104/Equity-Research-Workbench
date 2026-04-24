import { cn } from '@/lib/utils'
import type { TickerListItem } from '@/types/api'

type TickerListRowProps = {
  item: TickerListItem
  selected: boolean
  onSelect: (ticker: string) => void
}

export default function TickerListRow({
  item,
  selected,
  onSelect,
}: TickerListRowProps) {
  return (
    <button
      type="button"
      onClick={() => onSelect(item.ticker)}
      aria-pressed={selected}
      className={cn(
        'flex w-full items-center gap-3 border-b border-l-2 border-b-neutral-100 px-4 py-3 text-left transition-colors',
        selected
          ? 'border-l-accent-600 bg-accent-50'
          : 'border-l-transparent hover:bg-neutral-50',
      )}
    >
      <span className="w-16 shrink-0 font-mono text-sm font-medium text-neutral-900">
        {item.ticker}
      </span>
      <span className="truncate text-sm text-neutral-600">{item.name}</span>
    </button>
  )
}
