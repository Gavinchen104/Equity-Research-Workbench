import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function Hero() {
  return (
    <section className="mx-auto max-w-4xl px-8 py-16">
      <h1 className="text-4xl font-semibold tracking-tight text-neutral-900">
        Research US equities with real-portfolio P&amp;L tracking.
      </h1>
      <p className="mt-4 max-w-xl text-lg text-neutral-600">
        A cleaner lens on the US market — browse, research, and track positions
        without the Bloomberg tax.
      </p>
      <Link
        to="/workbench"
        className="mt-8 inline-flex items-center gap-2 rounded-md bg-accent-600 px-6 py-3 text-base font-medium text-white shadow-sm transition-colors hover:bg-accent-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-600 focus-visible:ring-offset-2"
      >
        Launch Workbench
        <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden />
      </Link>
    </section>
  )
}
