import { Link } from 'react-router-dom'
import Header from '@/components/shared/Header'

export default function Landing() {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header />
      <main className="flex-1">
        <div className="mx-auto max-w-4xl px-8 py-16">
          <h1 className="text-4xl font-semibold tracking-tight text-neutral-900">
            A cleaner lens on US equities.
          </h1>
          <p className="mt-4 max-w-xl text-lg text-neutral-600">
            Browse, research, and track positions without the Bloomberg tax.
          </p>
          <Link
            to="/workbench"
            className="mt-8 inline-flex items-center rounded-md bg-accent-600 px-6 py-3 text-base font-medium text-white shadow-sm transition-colors hover:bg-accent-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-600 focus-visible:ring-offset-2"
          >
            Open workbench
          </Link>
        </div>
      </main>
    </div>
  )
}
