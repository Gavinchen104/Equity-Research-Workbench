// Phase 8 — Portfolio drawer (CLAUDE.md §7, §8).
// Three contracts we care about:
//   1. Closed drawer renders nothing visible (Radix unmounts the panel)
//   2. Empty portfolio + open drawer shows the coached empty copy
//   3. With holdings + prices, totals render market value
//      and the row's remove action mutates the store

import { beforeEach, describe, expect, test, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { usePortfolio } from '@/store/portfolio'
import PortfolioDrawer from '@/components/workbench/PortfolioDrawer'

vi.mock('@/lib/queries', async () => {
  const actual =
    await vi.importActual<typeof import('@/lib/queries')>('@/lib/queries')
  return { ...actual, usePortfolioSnapshot: vi.fn() }
})

import { usePortfolioSnapshot } from '@/lib/queries'

const snapshotMock = vi.mocked(usePortfolioSnapshot)

function quote(ticker: string, close: number, change = 0) {
  return {
    ticker,
    todaysChange: change,
    todaysChangePerc: 0,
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

function setSnapshot(tickers: unknown[] | undefined) {
  snapshotMock.mockReturnValue({
    data: tickers ? { tickers, status: 'OK' } : undefined,
    isLoading: false,
    error: null,
    refetch: vi.fn(),
    isFetching: false,
  } as unknown as ReturnType<typeof usePortfolioSnapshot>)
}

describe('PortfolioDrawer', () => {
  beforeEach(() => {
    usePortfolio.setState({
      positions: [],
      drawerOpen: false,
      addFormTicker: null,
    })
    snapshotMock.mockReset()
    setSnapshot(undefined)
  })

  test('renders nothing when the drawer is closed', () => {
    render(<PortfolioDrawer />)
    expect(screen.queryByText(/portfolio/i)).not.toBeInTheDocument()
  })

  test('shows the empty-portfolio copy when opened with no holdings', () => {
    usePortfolio.setState({ drawerOpen: true })
    render(<PortfolioDrawer />)
    expect(
      screen.getByText(/your portfolio is empty/i),
    ).toBeInTheDocument()
  })

  test('renders a row per holding and totals the market value', () => {
    usePortfolio.setState({
      drawerOpen: true,
      positions: [
        {
          ticker: 'AAPL',
          shares: 10,
          costBasis: 100,
          addedAt: '2026-01-01T00:00:00Z',
        },
        {
          ticker: 'MSFT',
          shares: 2,
          costBasis: 400,
          addedAt: '2026-01-01T00:00:00Z',
        },
      ],
    })
    setSnapshot([quote('AAPL', 150), quote('MSFT', 500)])

    render(<PortfolioDrawer />)
    // 10*150 + 2*500 = 2500
    expect(screen.getByText('$2,500.00')).toBeInTheDocument()
    expect(screen.getByText('AAPL')).toBeInTheDocument()
    expect(screen.getByText('MSFT')).toBeInTheDocument()
  })

  test('row remove button removes the position from the store', () => {
    usePortfolio.setState({
      drawerOpen: true,
      positions: [
        {
          ticker: 'AAPL',
          shares: 10,
          costBasis: 100,
          addedAt: '2026-01-01T00:00:00Z',
        },
      ],
    })
    setSnapshot([quote('AAPL', 150)])

    render(<PortfolioDrawer />)
    fireEvent.click(screen.getByRole('button', { name: /remove AAPL/i }))

    expect(usePortfolio.getState().positions).toHaveLength(0)
  })
})
