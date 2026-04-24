import type { ReactNode } from 'react'

export type Stat = {
  label: string
  value: ReactNode
}

type StatGridProps = {
  stats: Stat[]
}

export default function StatGrid({ stats }: StatGridProps) {
  return (
    <dl className="grid grid-cols-3 gap-x-8 gap-y-6 border-y border-neutral-200 py-6">
      {stats.map((stat) => (
        <div key={stat.label}>
          <dt className="text-xs uppercase tracking-wide text-neutral-500">
            {stat.label}
          </dt>
          <dd className="mt-2 font-mono text-base text-neutral-900">
            {stat.value}
          </dd>
        </div>
      ))}
    </dl>
  )
}
