import { ExternalLink } from 'lucide-react'
import { compact } from '@/lib/format'
import type { TickerDetail } from '@/types/api'

type Props = {
  detail: TickerDetail
}

type Row = {
  label: string
  value: React.ReactNode
  mono?: boolean
}

export default function BackgroundSection({ detail }: Props) {
  const rows: Row[] = []

  if (detail.sic_description) {
    rows.push({ label: 'Sector', value: detail.sic_description })
  }

  const city = detail.address?.city
  const state = detail.address?.state
  if (city || state) {
    rows.push({
      label: 'Headquarters',
      value: [city, state].filter(Boolean).join(', '),
    })
  }

  if (detail.total_employees) {
    rows.push({
      label: 'Employees',
      value: compact.format(detail.total_employees),
      mono: true,
    })
  }

  if (detail.list_date) {
    rows.push({
      label: 'Listed',
      value: detail.list_date.slice(0, 4),
      mono: true,
    })
  }

  if (detail.homepage_url) {
    rows.push({
      label: 'Website',
      value: (
        <a
          href={detail.homepage_url}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 text-accent-600 hover:underline"
        >
          {detail.homepage_url.replace(/^https?:\/\/(www\.)?/, '')}
          <ExternalLink className="h-3 w-3" strokeWidth={1.75} />
        </a>
      ),
    })
  }

  if (rows.length === 0) return null

  return (
    <section className="mt-8">
      <h3 className="text-sm font-medium uppercase tracking-wide text-neutral-500">
        Background
      </h3>
      <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
        {rows.map((row) => (
          <div key={row.label} className="contents">
            <dt className="text-neutral-500">{row.label}</dt>
            <dd
              className={
                row.mono
                  ? 'font-mono text-neutral-900'
                  : 'text-neutral-900'
              }
            >
              {row.value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
