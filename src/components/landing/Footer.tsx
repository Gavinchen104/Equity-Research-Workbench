export default function Footer() {
  return (
    <footer className="border-t border-neutral-200 px-8 py-6">
      <div className="mx-auto flex max-w-4xl items-center justify-between gap-4">
        <p className="text-xs text-neutral-500">
          © {new Date().getFullYear()} Equity Research Workbench
        </p>
        <p className="text-xs text-neutral-500">
          Market data by Massive
        </p>
      </div>
    </footer>
  )
}
