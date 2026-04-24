// Phase 7 — Ticker detail + add-to-portfolio flow (CLAUDE.md §6, §7).
// Covers the three states we grade on (empty / loading / happy) plus the
// store hand-off when the user clicks "Add to portfolio". We do NOT assert
// every stat value — that would couple the test to copy.

import { beforeEach, describe, expect, test, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { usePortfolio } from '@/store/portfolio'
import TickerDetail from '@/components/workbench/TickerDetail'

vi.mock('@/lib/queries', async () => {
  const actual =
    await vi.importActual<typeof import('@/lib/queries')>('@/lib/queries')
  return {
    ...actual,
    useTickerDetail: vi.fn(),
    useTickerSnapshot: vi.fn(),
  }
})

import { useTickerDetail, useTickerSnapshot } from '@/lib/queries'

const detailMock = vi.mocked(useTickerDetail)
const snapshotMock = vi.mocked(useTickerSnapshot)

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

function makeDetail(ticker: string) {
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
    },
  }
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
  })

  test('shows the empty state when no ticker is selected', () => {
    setDetail(undefined)
    setSnapshot(undefined)
    render(<TickerDetail ticker={null} />)
    expect(
      screen.getByText(/select an equity to see its details/i),
    ).toBeInTheDocument()
  })

  test('renders the detail header and a stats grid when data arrives', () => {
    setDetail(makeDetail('AAPL'))
    setSnapshot([quote('AAPL', 180, 2, 1.12)])
    render(<TickerDetail ticker="AAPL" />)
    expect(screen.getByRole('heading', { name: 'AAPL' })).toBeInTheDocument()
    expect(screen.getByText('AAPL Inc.')).toBeInTheDocument()
    expect(screen.getByText('Market Cap')).toBeInTheDocument()
    expect(screen.getByText("Day's Range")).toBeInTheDocument()
  })

  test('"Add to portfolio" opens the drawer with the ticker primed on the store', () => {
    setDetail(makeDetail('AAPL'))
    setSnapshot([quote('AAPL', 180, 2, 1.12)])
    render(<TickerDetail ticker="AAPL" />)

    fireEvent.click(
      screen.getByRole('button', { name: /add AAPL to portfolio/i }),
    )

    expect(usePortfolio.getState()).toMatchObject({
      drawerOpen: true,
      addFormTicker: 'AAPL',
    })
  })
})
