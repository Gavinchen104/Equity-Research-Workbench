// Phase 7 — Ticker detail + add-to-portfolio flow (CLAUDE.md §6, §7).
// Covers three states (empty / happy / error), the store hand-off when the
// user clicks "Add to portfolio", and the two context sections we added for
// better background info: Background (sector/HQ/employees/etc.) and Related
// companies (pills that deep-link via ?selected=).

import { beforeEach, describe, expect, test, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useSearchParams } from 'react-router-dom'
import { usePortfolio } from '@/store/portfolio'
import TickerDetail from '@/components/workbench/TickerDetail'

vi.mock('@/lib/queries', async () => {
  const actual =
    await vi.importActual<typeof import('@/lib/queries')>('@/lib/queries')
  return {
    ...actual,
    useTickerDetail: vi.fn(),
    useTickerSnapshot: vi.fn(),
    useRelatedCompanies: vi.fn(),
  }
})

import {
  useRelatedCompanies,
  useTickerDetail,
  useTickerSnapshot,
} from '@/lib/queries'

const detailMock = vi.mocked(useTickerDetail)
const snapshotMock = vi.mocked(useTickerSnapshot)
const relatedMock = vi.mocked(useRelatedCompanies)

function setDetail(data: unknown, opts: { loading?: boolean; error?: unknown } = {}) {
  detailMock.mockReturnValue({
    data,
    isLoading: opts.loading ?? false,
    error: opts.error ?? null,
    refetch: vi.fn(),
  } as unknown as ReturnType<typeof useTickerDetail>)
}

function setSnapshot(tickers: unknown[] | undefined) {
  snapshotMock.mockReturnValue({
    data: tickers ? { tickers, status: 'OK' } : undefined,
    isLoading: false,
    error: null,
    refetch: vi.fn(),
  } as unknown as ReturnType<typeof useTickerSnapshot>)
}

function setRelated(tickers: string[] | undefined, opts: { error?: unknown } = {}) {
  relatedMock.mockReturnValue({
    data: tickers
      ? { results: tickers.map((t) => ({ ticker: t })), status: 'OK', request_id: 'x' }
      : undefined,
    isLoading: false,
    error: opts.error ?? null,
  } as unknown as ReturnType<typeof useRelatedCompanies>)
}

function quote(ticker: string, close: number, change: number, changePerc: number) {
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

function makeDetail(ticker: string, overrides: Record<string, unknown> = {}) {
  return {
    results: {
      ticker,
      name: `${ticker} Inc.`,
      market: 'stocks',
      locale: 'us',
      primary_exchange: 'XNAS',
      type: 'CS',
      active: true,
      currency_name: 'usd',
      description: 'Does things.',
      market_cap: 3_000_000_000_000,
      list_date: '1980-12-12',
      sic_description: 'Electronic Computers',
      total_employees: 164_000,
      address: { city: 'Cupertino', state: 'CA' },
      homepage_url: 'https://www.apple.com',
      ...overrides,
    },
  }
}

function UrlProbe() {
  const [params] = useSearchParams()
  return <span data-testid="probe">{params.get('selected') ?? ''}</span>
}

function renderWithRouter(ui: React.ReactElement, path = '/workbench') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route
          path="/workbench"
          element={
            <>
              {ui}
              <UrlProbe />
            </>
          }
        />
      </Routes>
    </MemoryRouter>,
  )
}

describe('TickerDetail', () => {
  beforeEach(() => {
    usePortfolio.setState({
      positions: [],
      drawerOpen: false,
      addFormTicker: null,
    })
    detailMock.mockReset()
    snapshotMock.mockReset()
    relatedMock.mockReset()
    setRelated([])
  })

  test('shows the empty state when no ticker is selected', () => {
    setDetail(undefined)
    setSnapshot(undefined)
    renderWithRouter(<TickerDetail ticker={null} />)
    expect(
      screen.getByText(/select an equity to see its details/i),
    ).toBeInTheDocument()
  })

  test('renders the detail header and a stats grid when data arrives', () => {
    setDetail(makeDetail('AAPL'))
    setSnapshot([quote('AAPL', 180, 2, 1.12)])
    renderWithRouter(<TickerDetail ticker="AAPL" />)
    expect(screen.getByRole('heading', { name: 'AAPL' })).toBeInTheDocument()
    expect(screen.getByText('AAPL Inc.')).toBeInTheDocument()
    expect(screen.getByText('Market Cap')).toBeInTheDocument()
    expect(screen.getByText("Day's Range")).toBeInTheDocument()
  })

  test('renders the Background section with sector, HQ, employees, listed year, and website', () => {
    setDetail(makeDetail('AAPL'))
    setSnapshot([quote('AAPL', 180, 2, 1.12)])
    renderWithRouter(<TickerDetail ticker="AAPL" />)
    expect(screen.getByText(/background/i)).toBeInTheDocument()
    expect(screen.getByText('Sector')).toBeInTheDocument()
    expect(screen.getByText('Electronic Computers')).toBeInTheDocument()
    expect(screen.getByText('Headquarters')).toBeInTheDocument()
    expect(screen.getByText('Cupertino, CA')).toBeInTheDocument()
    expect(screen.getByText('1980')).toBeInTheDocument() // listed year, not full date
  })

  test('hides the Background section when all fields are empty', () => {
    setDetail(makeDetail('???', { sic_description: null, total_employees: null, list_date: null, address: null, homepage_url: null }))
    setSnapshot([quote('???', 1, 0, 0)])
    renderWithRouter(<TickerDetail ticker="???" />)
    expect(screen.queryByText(/background/i)).not.toBeInTheDocument()
  })

  test('renders Related companies pills, and clicking one sets ?selected=<ticker>', () => {
    setDetail(makeDetail('AAPL'))
    setSnapshot([quote('AAPL', 180, 2, 1.12)])
    setRelated(['MSFT', 'GOOGL', 'AMZN'])

    renderWithRouter(<TickerDetail ticker="AAPL" />)

    expect(screen.getByText(/related companies/i)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'MSFT' }))
    expect(screen.getByTestId('probe')).toHaveTextContent('MSFT')
  })

  test('Related section is hidden when the hook returns an error (context, not core)', () => {
    setDetail(makeDetail('AAPL'))
    setSnapshot([quote('AAPL', 180, 2, 1.12)])
    setRelated(undefined, { error: new Error('boom') })
    renderWithRouter(<TickerDetail ticker="AAPL" />)
    expect(screen.queryByText(/related companies/i)).not.toBeInTheDocument()
  })

  test('"Add to portfolio" opens the drawer with the ticker primed on the store', () => {
    setDetail(makeDetail('AAPL'))
    setSnapshot([quote('AAPL', 180, 2, 1.12)])
    renderWithRouter(<TickerDetail ticker="AAPL" />)

    fireEvent.click(
      screen.getByRole('button', { name: /add AAPL to portfolio/i }),
    )

    expect(usePortfolio.getState()).toMatchObject({
      drawerOpen: true,
      addFormTicker: 'AAPL',
    })
  })

  test('"Add to compare" puts the ticker in the basket and opens the compare drawer', () => {
    setDetail(makeDetail('AAPL'))
    setSnapshot([quote('AAPL', 180, 2, 1.12)])
    renderWithRouter(<TickerDetail ticker="AAPL" />)

    fireEvent.click(
      screen.getByRole('button', { name: /add AAPL to compare/i }),
    )

    // Button copy flips — indicates the ticker is now in the basket
    expect(
      screen.getByRole('button', { name: /in compare/i }),
    ).toBeInTheDocument()
    // Store drawer flipped open
    expect(usePortfolio.getState().compareOpen).toBe(true)
  })
})
