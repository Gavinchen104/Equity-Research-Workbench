import { useSearchParams } from 'react-router-dom'
import Header from '@/components/shared/Header'
import CompareDrawer from '@/components/workbench/CompareDrawer'
import PortfolioDrawer from '@/components/workbench/PortfolioDrawer'
import TickerDetail from '@/components/workbench/TickerDetail'
import TickerList from '@/components/workbench/TickerList'

export default function Workbench() {
  const [params] = useSearchParams()
  const query = params.get('q') ?? ''
  const selected = params.get('selected')

  return (
    <div className="flex h-screen flex-col bg-neutral-50">
      <Header />
      <div className="flex flex-1 overflow-hidden">
        <aside className="flex w-panel shrink-0 flex-col overflow-hidden border-r border-neutral-200 bg-white">
          <TickerList query={query} selected={selected} />
        </aside>
        <section className="flex-1 overflow-y-auto">
          <TickerDetail ticker={selected} />
        </section>
      </div>
      <PortfolioDrawer />
      <CompareDrawer />
    </div>
  )
}
