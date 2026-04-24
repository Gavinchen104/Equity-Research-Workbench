import type { LucideIcon } from 'lucide-react'
import { AlertCircle } from 'lucide-react'

type ErrorStateProps = {
  icon?: LucideIcon
  title?: string
  description?: string
  onRetry?: () => void
  retryLabel?: string
}

export default function ErrorState({
  icon: Icon = AlertCircle,
  title = "Couldn't load this right now.",
  description,
  onRetry,
  retryLabel = 'Try again',
}: ErrorStateProps) {
  return (
    <div className="flex h-full flex-col items-center justify-center px-8 py-16 text-center">
      <Icon
        className="h-8 w-8 text-neutral-300"
        strokeWidth={1.5}
        aria-hidden
      />
      <h3 className="mt-4 text-base font-medium text-neutral-900">{title}</h3>
      {description && (
        <p className="mt-1 max-w-sm text-sm text-neutral-500">{description}</p>
      )}
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-6 inline-flex items-center rounded-md border border-neutral-200 bg-white px-4 py-2 text-sm font-medium text-neutral-700 transition-colors hover:bg-neutral-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-600 focus-visible:ring-offset-2"
        >
          {retryLabel}
        </button>
      )}
    </div>
  )
}
