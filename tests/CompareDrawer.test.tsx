// Phase 9 — Compare drawer on the workbench (CLAUDE.md §6 Compare).
// Contract:
//   - Drawer hidden when compareOpen is false
//   - Open + empty basket → empty-basket copy
//   - Open + tickers in ?compare → CompareTable renders a column per ticker
//   - ✕ on a column removes it from ?compare
//   - Add input appends to ?compare (uppercased, deduped)
//   - Input disabled past MAX_COMPARE (4)

import { beforeEach, describe, expect, test, vi } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useSearchParams } from 'react-router-dom'
import CompareDrawer from '@/components/workbench/CompareDrawer'
import { usePortfolio } from '@/store/portfolio'

vi.mock('@/lib/queries', async () => {
  const actual =
    await vi.importActual<typeof import('@/lib/queries')>('@/lib/queries')
  return {
    ...actual,
    usePortfolioSnapshot: vi.fn(),
    useTickerDetails: vi.fn(),
  }
})

import { usePortfolioSnapshot, useTickerDetails } from '@/lib/queries'

const snapshotMock = vi.mocked(usePortfolioSnapshot)
const detailsMock = vi.mocked(useTickerDetails)

function snapshotQuote(ticker: string, close: number, change = 0, changePerc = 0) {
  return {
    ticker,
    todaysChange: change,
    todaysChangePerc: changePerc,
    updated: Date.now(),
    day: { o: close, h: close, l: close, c: close, v: 1_000_000, vw: close },
    prevDay: {
      o: close - change,
      h: close - change,
      l: close - change,
      c: close - change,
      v: 1_000_000,
      vw: close - change,
    },
  }
}

function detailFor(ticker: string) {
  return {
    data: {
      results: {
        ticker,
        name: `${ticker} Inc.`,
        market: 'stocks',
        locale: 'us',
        primary_exchange: 'XNAS',
        type: 'CS',
        active: true,
        currency_name: 'usd',
        market_cap: 1_000_000_000_000,
        sic_description: 'Things',
        total_employees: 1000,
        list_date: '2000-01-01',
      },
    },
    isLoading: false,
    error: null,
    refetch: vi.fn(),
  }
}

function setSnapshot(tickers: unknown[] | undefined) {
  snapshotMock.mockReturnValue({
    data: tickers ? { tickers, status: 'OK' } : undefined,
    isLoading: false,
    error: null,
    refetch: vi.fn(),
    isFetching: false,
  } as unknown as ReturnType<typeof usePortfolioSnapshot>)
}

function setDetails(results: ReturnType<typeof detailFor>[]) {
  detailsMock.mockReturnValue(
    results as unknown as ReturnType<typeof useTickerDetails>,
  )
}

function UrlProbe() {
  const [params] = useSearchParams()
  return <span data-testid="url">{params.get('compare') ?? ''}</span>
}

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route
          path="/workbench"
          element={
            <>
              <CompareDrawer />
              <UrlProbe />
            </>
          }
        />
      </Routes>
    </MemoryRouter>,
  )
}

describe('CompareDrawer', () => {
  beforeEach(() => {
    usePortfolio.setState({
      positions: [],
      drawerOpen: false,
      addFormTicker: null,
      compareOpen: false,
    })
    snapshotMock.mockReset()
    detailsMock.mockReset()
    setSnapshot(undefined)
    setDetails([])
  })

  test('renders nothing when the drawer is closed', () => {
    renderAt('/workbench')
    expect(screen.queryByText(/your compare basket is empty/i)).not.toBeInTheDocument()
  })

  test('shows the empty-basket copy when opened with no tickers', () => {
    usePortfolio.setState({ compareOpen: true })
    renderAt('/workbench')
    expect(
      screen.getByText(/your compare basket is empty/i),
    ).toBeInTheDocument()
  })

  test('renders the compare table with a column per ticker in ?compare', () => {
    usePortfolio.setState({ compareOpen: true })
    setSnapshot([snapshotQuote('AAPL', 180), snapshotQuote('MSFT', 410)])
    setDetails([detailFor('AAPL'), detailFor('MSFT')])

    renderAt('/workbench?compare=AAPL,MSFT')

    expect(screen.getByRole('columnheader', { name: /AAPL/ })).toBeInTheDocument()
    expect(screen.getByRole('columnheader', { name: /MSFT/ })).toBeInTheDocument()
    expect(screen.getByText('$180.00')).toBeInTheDocument()
    expect(screen.getByText('$410.00')).toBeInTheDocument()
  })

  test('clicking a column ✕ removes that ticker from ?compare', () => {
    usePortfolio.setState({ compareOpen: true })
    setSnapshot([snapshotQuote('AAPL', 180), snapshotQuote('MSFT', 410)])
    setDetails([detailFor('AAPL'), detailFor('MSFT')])

    renderAt('/workbench?compare=AAPL,MSFT')

    const aaplHeader = screen.getByRole('columnheader', { name: /AAPL/ })
    fireEvent.click(within(aaplHeader).getByRole('button', { name: /remove AAPL/i }))

    expect(screen.getByTestId('url')).toHaveTextContent('MSFT')
    expect(screen.getByTestId('url').textContent).not.toContain('AAPL')
  })

  test('Add input appends to ?compare, uppercased', () => {
    usePortfolio.setState({ compareOpen: true })
    renderAt('/workbench')

    const input = screen.getByPlaceholderText(/add ticker/i)
    fireEvent.change(input, { target: { value: 'nvda' } })
    fireEvent.click(screen.getByRole('button', { name: /add/i }))

    expect(screen.getByTestId('url')).toHaveTextContent('NVDA')
  })

  test('input disables when the basket hits MAX_COMPARE (4)', () => {
    usePortfolio.setState({ compareOpen: true })
    setSnapshot([])
    setDetails([
      detailFor('AAPL'),
      detailFor('MSFT'),
      detailFor('NVDA'),
      detailFor('GOOGL'),
    ])

    renderAt('/workbench?compare=AAPL,MSFT,NVDA,GOOGL')
    const input = screen.getByLabelText(/add ticker/i) as HTMLInputElement
    expect(input).toBeDisabled()
  })
})
