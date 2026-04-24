import { MousePointerClick } from 'lucide-react'
import EmptyState from '@/components/shared/EmptyState'

type TickerDetailProps = {
  ticker: string | null
}

export default function TickerDetail({ ticker }: TickerDetailProps) {
  if (!ticker) {
    return (
      <EmptyState
        icon={MousePointerClick}
        title="Select an equity to see its details."
      />
    )
  }

  return (
    <div className="p-8">
      <p className="text-xs uppercase tracking-wide text-neutral-500">
        Selected
      </p>
      <h2 className="mt-2 font-mono text-2xl font-medium text-neutral-900">
        {ticker}
      </h2>
      <p className="mt-4 text-sm text-neutral-500">
        Detail view renders here.
      </p>
    </div>
  )
}
