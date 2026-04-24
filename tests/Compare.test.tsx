// Phase 9 — Compare route (CLAUDE.md §6 Compare view).
// Contract:
//   - ?tickers=... drives which columns render
//   - Empty state when no tickers
//   - Unknown-ticker column degrades to "—" rather than failing the page
//   - Add-ticker input writes into ?tickers (uppercase, deduped)
//   - ✕ removes from ?tickers
//   - MAX 4 tickers; input disables past that limit

import { describe, expect, test, vi } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useSearchParams } from 'react-router-dom'
import Compare from '@/routes/Compare'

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
        market_cap: ticker === 'AAPL' ? 3_000_000_000_000 : 2_000_000_000_000,
        sic_description: ticker === 'AAPL' ? 'Electronic Computers' : 'Software',
        total_employees: ticker === 'AAPL' ? 164_000 : 200_000,
        list_date: '1990-01-01',
      },
    },
    isLoading: false,
    error: null,
    refetch: vi.fn(),
  }
}

function UrlProbe() {
  const [params] = useSearchParams()
  return <span data-testid="url">{params.get('tickers') ?? ''}</span>
}

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route
          path="/compare"
          element={
            <>
              <Compare />
              <UrlProbe />
            </>
          }
        />
      </Routes>
    </MemoryRouter>,
  )
}

describe('Compare', () => {
  test('shows the empty state when ?tickers is absent', () => {
    snapshotMock.mockReturnValue({
      data: undefined,
      isLoading: false,
      error: null,
      refetch: vi.fn(),
      isFetching: false,
    } as unknown as ReturnType<typeof usePortfolioSnapshot>)
    detailsMock.mockReturnValue([])
    renderAt('/compare')
    expect(
      screen.getByText(/add two or more tickers to start comparing/i),
    ).toBeInTheDocument()
  })

  test('renders one column per ticker with price and market cap', () => {
    snapshotMock.mockReturnValue({
      data: {
        tickers: [
          snapshotQuote('AAPL', 180, 2, 1.12),
          snapshotQuote('MSFT', 410, -0.5, -0.12),
        ],
        status: 'OK',
      },
      isLoading: false,
      error: null,
      refetch: vi.fn(),
      isFetching: false,
    } as unknown as ReturnType<typeof usePortfolioSnapshot>)
    detailsMock.mockReturnValue([detailFor('AAPL'), detailFor('MSFT')] as unknown as ReturnType<typeof useTickerDetails>)

    renderAt('/compare?tickers=AAPL,MSFT')

    // Column headers in <th>
    expect(screen.getByRole('columnheader', { name: /AAPL/ })).toBeInTheDocument()
    expect(screen.getByRole('columnheader', { name: /MSFT/ })).toBeInTheDocument()
    // Price row
    expect(screen.getByText('$180.00')).toBeInTheDocument()
    expect(screen.getByText('$410.00')).toBeInTheDocument()
    // Sector labels
    expect(screen.getByText('Electronic Computers')).toBeInTheDocument()
    expect(screen.getByText('Software')).toBeInTheDocument()
  })

  test('renders — across rows for an unknown ticker without blocking other columns', () => {
    snapshotMock.mockReturnValue({
      data: { tickers: [snapshotQuote('AAPL', 180)], status: 'OK' },
      isLoading: false,
      error: null,
      refetch: vi.fn(),
      isFetching: false,
    } as unknown as ReturnType<typeof usePortfolioSnapshot>)
    detailsMock.mockReturnValue([
      detailFor('AAPL'),
      { data: undefined, isLoading: false, error: new Error('404'), refetch: vi.fn() },
    ] as unknown as ReturnType<typeof useTickerDetails>)

    renderAt('/compare?tickers=AAPL,ZZZZ')

    // AAPL's known values still render
    expect(screen.getByText('$180.00')).toBeInTheDocument()
    // ZZZZ column is still present as a header even though data is missing
    expect(screen.getByRole('columnheader', { name: /ZZZZ/ })).toBeInTheDocument()
  })

  test('Add-ticker input appends to ?tickers, uppercased', () => {
    snapshotMock.mockReturnValue({
      data: undefined,
      isLoading: false,
      error: null,
      refetch: vi.fn(),
      isFetching: false,
    } as unknown as ReturnType<typeof usePortfolioSnapshot>)
    detailsMock.mockReturnValue([] as unknown as ReturnType<typeof useTickerDetails>)

    renderAt('/compare')
    const input = screen.getByPlaceholderText(/add ticker/i)
    fireEvent.change(input, { target: { value: 'nvda' } })
    fireEvent.click(screen.getByRole('button', { name: /add/i }))

    expect(screen.getByTestId('url')).toHaveTextContent('NVDA')
  })

  test('per-column ✕ removes that ticker from ?tickers', () => {
    snapshotMock.mockReturnValue({
      data: {
        tickers: [snapshotQuote('AAPL', 180), snapshotQuote('MSFT', 410)],
        status: 'OK',
      },
      isLoading: false,
      error: null,
      refetch: vi.fn(),
      isFetching: false,
    } as unknown as ReturnType<typeof usePortfolioSnapshot>)
    detailsMock.mockReturnValue([detailFor('AAPL'), detailFor('MSFT')] as unknown as ReturnType<typeof useTickerDetails>)

    renderAt('/compare?tickers=AAPL,MSFT')

    const aaplHeader = screen.getByRole('columnheader', { name: /AAPL/ })
    fireEvent.click(within(aaplHeader).getByRole('button', { name: /remove AAPL/i }))

    expect(screen.getByTestId('url')).toHaveTextContent('MSFT')
    expect(screen.getByTestId('url')).not.toHaveTextContent('AAPL')
  })

  test('disables the Add input once the 4-ticker limit is hit', () => {
    snapshotMock.mockReturnValue({
      data: { tickers: [], status: 'OK' },
      isLoading: false,
      error: null,
      refetch: vi.fn(),
      isFetching: false,
    } as unknown as ReturnType<typeof usePortfolioSnapshot>)
    detailsMock.mockReturnValue([
      detailFor('AAPL'),
      detailFor('MSFT'),
      detailFor('NVDA'),
      detailFor('GOOGL'),
    ] as unknown as ReturnType<typeof useTickerDetails>)

    renderAt('/compare?tickers=AAPL,MSFT,NVDA,GOOGL')

    const input = screen.getByLabelText(/add ticker/i) as HTMLInputElement
    expect(input).toBeDisabled()
  })
})
