import type { LucideIcon } from 'lucide-react'

type EmptyStateProps = {
  icon?: LucideIcon
  title: string
  description?: string
}

export default function EmptyState({ icon: Icon, title, description }: EmptyStateProps) {
  return (
    <div className="flex h-full flex-col items-center justify-center px-8 py-16 text-center">
      {Icon && (
        <Icon
          className="h-8 w-8 text-neutral-300"
          strokeWidth={1.5}
          aria-hidden
        />
      )}
      <h3 className="mt-4 text-base font-medium text-neutral-900">{title}</h3>
      {description && (
        <p className="mt-1 max-w-sm text-sm text-neutral-500">{description}</p>
      )}
    </div>
  )
}
