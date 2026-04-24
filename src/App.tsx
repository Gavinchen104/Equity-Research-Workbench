function App() {
  return (
    <main className="min-h-screen bg-neutral-50 p-8">
      <h1 className="text-4xl font-semibold text-neutral-900">
        Equity Research Workbench
      </h1>
      <p className="mt-2 text-base text-neutral-600">
        Scaffold sanity check — Geist sans above, Geist mono and brand amber below.
      </p>
      <div className="mt-6 inline-flex items-center gap-3 rounded-lg bg-accent-600 px-4 py-2 text-white">
        <span className="font-mono text-sm">AAPL</span>
        <span className="font-mono text-sm">$189.42</span>
        <span className="font-mono text-sm text-positive-50">+1.24%</span>
      </div>
    </main>
  )
}

export default App
