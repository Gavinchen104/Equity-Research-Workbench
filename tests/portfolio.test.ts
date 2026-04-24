// Phase 4 — Portfolio store (CLAUDE.md §4, §7).
// The store is the one place state survives a reload, so correctness here
// directly decides whether a user's cost basis is right.
//
// Covered here:
//   - add / edit / remove
//   - weighted-average cost basis on re-add of the same ticker
//   - drawer + add-form transient UI slices
//   - persistence (positions only — partialize strips UI state)
//   - pure P&L selectors (positionPnL, portfolioPnL)

import { beforeEach, describe, expect, test } from 'vitest'
import {
  portfolioPnL,
  positionPnL,
  usePortfolio,
  type Position,
} from '@/store/portfolio'

function resetStore() {
  usePortfolio.setState({
    positions: [],
    drawerOpen: false,
    addFormTicker: null,
  })
  localStorage.clear()
}

describe('usePortfolio — add / edit / remove', () => {
  beforeEach(resetStore)

  test('adds a new position with current timestamp', () => {
    const before = Date.now()
    const result = usePortfolio
      .getState()
      .addPosition({ ticker: 'AAPL', shares: 10, costBasis: 150 })
    const [pos] = usePortfolio.getState().positions

    expect(result).toEqual({ merged: false, shares: 10, costBasis: 150 })
    expect(pos).toMatchObject({ ticker: 'AAPL', shares: 10, costBasis: 150 })
    expect(new Date(pos.addedAt).getTime()).toBeGreaterThanOrEqual(before)
  })

  test('merges duplicate ticker with weighted-average cost basis', () => {
    const { addPosition } = usePortfolio.getState()
    addPosition({ ticker: 'AAPL', shares: 10, costBasis: 100 })
    const second = addPosition({ ticker: 'AAPL', shares: 30, costBasis: 200 })

    // 10*100 + 30*200 = 7000, /40 shares = 175
    expect(second).toEqual({ merged: true, shares: 40, costBasis: 175 })
    expect(usePortfolio.getState().positions).toHaveLength(1)
  })

  test('editPosition replaces shares and cost basis in place', () => {
    const { addPosition, editPosition } = usePortfolio.getState()
    addPosition({ ticker: 'AAPL', shares: 10, costBasis: 100 })
    editPosition('AAPL', 5, 120)
    const [pos] = usePortfolio.getState().positions
    expect(pos).toMatchObject({ ticker: 'AAPL', shares: 5, costBasis: 120 })
  })

  test('removePosition drops only the target ticker', () => {
    const { addPosition, removePosition } = usePortfolio.getState()
    addPosition({ ticker: 'AAPL', shares: 10, costBasis: 100 })
    addPosition({ ticker: 'MSFT', shares: 2, costBasis: 400 })
    removePosition('AAPL')
    const tickers = usePortfolio.getState().positions.map((p) => p.ticker)
    expect(tickers).toEqual(['MSFT'])
  })
})

describe('usePortfolio — drawer + add-form UI slices', () => {
  beforeEach(resetStore)

  test('openDrawer / closeDrawer flip drawerOpen', () => {
    usePortfolio.getState().openDrawer()
    expect(usePortfolio.getState().drawerOpen).toBe(true)
    usePortfolio.getState().closeDrawer()
    expect(usePortfolio.getState().drawerOpen).toBe(false)
  })

  test('closeDrawer also dismisses any pending add form', () => {
    usePortfolio.getState().requestAddPosition('AAPL')
    expect(usePortfolio.getState().addFormTicker).toBe('AAPL')
    usePortfolio.getState().closeDrawer()
    expect(usePortfolio.getState().addFormTicker).toBeNull()
  })

  test('requestAddPosition opens the drawer with the ticker primed', () => {
    usePortfolio.getState().requestAddPosition('MSFT')
    expect(usePortfolio.getState()).toMatchObject({
      drawerOpen: true,
      addFormTicker: 'MSFT',
    })
  })

  test('toggleDrawer clears add-form state when closing', () => {
    usePortfolio.getState().requestAddPosition('AAPL')
    usePortfolio.getState().toggleDrawer()
    expect(usePortfolio.getState().drawerOpen).toBe(false)
    expect(usePortfolio.getState().addFormTicker).toBeNull()
  })
})

describe('usePortfolio — persistence', () => {
  beforeEach(resetStore)

  test('writes positions to localStorage under erw:portfolio', () => {
    usePortfolio
      .getState()
      .addPosition({ ticker: 'AAPL', shares: 1, costBasis: 100 })
    const raw = localStorage.getItem('erw:portfolio')
    expect(raw).not.toBeNull()
    const parsed = JSON.parse(raw!) as { state: { positions: Position[] } }
    expect(parsed.state.positions[0]).toMatchObject({
      ticker: 'AAPL',
      shares: 1,
    })
  })

  test('partialize strips transient UI state (drawerOpen, addFormTicker)', () => {
    usePortfolio.getState().requestAddPosition('AAPL')
    usePortfolio
      .getState()
      .addPosition({ ticker: 'AAPL', shares: 1, costBasis: 100 })
    const raw = localStorage.getItem('erw:portfolio')
    const parsed = JSON.parse(raw!) as { state: Record<string, unknown> }
    expect(parsed.state).not.toHaveProperty('drawerOpen')
    expect(parsed.state).not.toHaveProperty('addFormTicker')
  })
})

describe('positionPnL', () => {
  test('computes market/cost value, absolute P&L, and P&L %', () => {
    const p: Position = {
      ticker: 'AAPL',
      shares: 10,
      costBasis: 100,
      addedAt: '2026-01-01T00:00:00Z',
    }
    const pnl = positionPnL(p, 150)
    expect(pnl).toEqual({
      marketValue: 1500,
      costValue: 1000,
      pnl: 500,
      pnlPct: 0.5,
    })
  })

  test('returns negative P&L when price is below cost basis', () => {
    const p: Position = {
      ticker: 'AAPL',
      shares: 10,
      costBasis: 100,
      addedAt: '2026-01-01T00:00:00Z',
    }
    expect(positionPnL(p, 80).pnl).toBe(-200)
  })
})

describe('portfolioPnL', () => {
  const aapl: Position = {
    ticker: 'AAPL',
    shares: 10,
    costBasis: 100,
    addedAt: '2026-01-01T00:00:00Z',
  }
  const msft: Position = {
    ticker: 'MSFT',
    shares: 2,
    costBasis: 400,
    addedAt: '2026-01-01T00:00:00Z',
  }

  test('sums market value and cost value across positions with known prices', () => {
    const prices = new Map([
      ['AAPL', 150],
      ['MSFT', 500],
    ])
    const pnl = portfolioPnL([aapl, msft], prices)
    expect(pnl.marketValue).toBe(10 * 150 + 2 * 500)
    expect(pnl.costValue).toBe(10 * 100 + 2 * 400)
    expect(pnl.pnl).toBe(pnl.marketValue - pnl.costValue)
  })

  test('skips positions whose price is not yet known (no partial cost inclusion)', () => {
    // If a ticker's price hasn't arrived yet, we must NOT count its cost —
    // otherwise the total is guaranteed to be wrong while prices load.
    const prices = new Map([['AAPL', 150]])
    const pnl = portfolioPnL([aapl, msft], prices)
    expect(pnl.marketValue).toBe(10 * 150)
    expect(pnl.costValue).toBe(10 * 100)
  })

  test('returns pnlPct = 0 when cost basis is zero (avoids division by zero)', () => {
    expect(portfolioPnL([], new Map()).pnlPct).toBe(0)
  })
})
