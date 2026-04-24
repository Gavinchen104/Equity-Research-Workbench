type TickerListProps = {
  query: string
  type: string
  selected: string | null
}

export default function TickerList({ query, selected }: TickerListProps) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-2 px-8 text-center">
      <p className="text-sm text-neutral-500">Ticker list renders here.</p>
      {(query || selected) && (
        <dl className="mt-4 space-y-1 text-xs">
          {query && (
            <div className="flex gap-2">
              <dt className="text-neutral-500">Query:</dt>
              <dd className="font-mono text-neutral-900">{query}</dd>
            </div>
          )}
          {selected && (
            <div className="flex gap-2">
              <dt className="text-neutral-500">Selected:</dt>
              <dd className="font-mono text-neutral-900">{selected}</dd>
            </div>
          )}
        </dl>
      )}
    </div>
  )
}
