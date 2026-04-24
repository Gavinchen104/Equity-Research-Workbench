import { Plus } from 'lucide-react'
import { useState, type FormEvent } from 'react'

type Props = {
  onAdd: (ticker: string) => void
  disabled?: boolean
  disabledReason?: string
}

export default function CompareTickerInput({
  onAdd,
  disabled,
  disabledReason,
}: Props) {
  const [value, setValue] = useState('')

  function submit(e: FormEvent) {
    e.preventDefault()
    const cleaned = value.trim().toUpperCase()
    if (!cleaned) return
    onAdd(cleaned)
    setValue('')
  }

  return (
    <form onSubmit={submit} className="flex items-center gap-2">
      <label className="sr-only" htmlFor="compare-add">
        Add ticker
      </label>
      <input
        id="compare-add"
        type="text"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={disabled ? disabledReason : 'Add ticker (e.g. NVDA)'}
        disabled={disabled}
        spellCheck={false}
        autoCapitalize="characters"
        className="w-48 rounded-md border border-neutral-200 bg-white px-3 py-2 font-mono text-sm text-neutral-900 placeholder:text-neutral-400 placeholder:font-sans focus:border-accent-600 focus:outline-none focus:ring-2 focus:ring-accent-600/20 disabled:bg-neutral-50 disabled:text-neutral-400"
      />
      <button
        type="submit"
        disabled={disabled || !value.trim()}
        className="inline-flex items-center gap-1 rounded-md bg-accent-600 px-3 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-accent-500 disabled:cursor-not-allowed disabled:bg-neutral-300 disabled:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-600 focus-visible:ring-offset-2"
      >
        <Plus className="h-4 w-4" strokeWidth={1.75} />
        Add
      </button>
    </form>
  )
}
