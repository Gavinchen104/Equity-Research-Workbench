import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type Position = {
  ticker: string
  shares: number
  costBasis: number
  addedAt: string
}

export type AddResult = {
  merged: boolean
  shares: number
  costBasis: number
}

type PortfolioState = {
  positions: Position[]
  drawerOpen: boolean
  addFormTicker: string | null
  compareOpen: boolean
  addPosition: (input: { ticker: string; shares: number; costBasis: number }) => AddResult
  editPosition: (ticker: string, shares: number, costBasis: number) => void
  removePosition: (ticker: string) => void
  openDrawer: () => void
  closeDrawer: () => void
  toggleDrawer: () => void
  requestAddPosition: (ticker: string) => void
  dismissAddForm: () => void
  openCompare: () => void
  closeCompare: () => void
  toggleCompare: () => void
}

export const usePortfolio = create<PortfolioState>()(
  persist(
    (set, get) => ({
      positions: [],
      drawerOpen: false,
      addFormTicker: null,
      compareOpen: false,

      addPosition: ({ ticker, shares, costBasis }) => {
        const existing = get().positions.find((p) => p.ticker === ticker)
        if (existing) {
          const totalShares = existing.shares + shares
          const weightedCost =
            (existing.shares * existing.costBasis + shares * costBasis) / totalShares
          set((state) => ({
            positions: state.positions.map((p) =>
              p.ticker === ticker
                ? { ...p, shares: totalShares, costBasis: weightedCost }
                : p,
            ),
          }))
          return { merged: true, shares: totalShares, costBasis: weightedCost }
        }
        set((state) => ({
          positions: [
            ...state.positions,
            { ticker, shares, costBasis, addedAt: new Date().toISOString() },
          ],
        }))
        return { merged: false, shares, costBasis }
      },

      editPosition: (ticker, shares, costBasis) => {
        set((state) => ({
          positions: state.positions.map((p) =>
            p.ticker === ticker ? { ...p, shares, costBasis } : p,
          ),
        }))
      },

      removePosition: (ticker) => {
        set((state) => ({
          positions: state.positions.filter((p) => p.ticker !== ticker),
        }))
      },

      // Portfolio drawer — mutually exclusive with compare drawer (they both
      // right-slide and shouldn't stack).
      openDrawer: () =>
        set({ drawerOpen: true, compareOpen: false }),
      closeDrawer: () => set({ drawerOpen: false, addFormTicker: null }),
      toggleDrawer: () => {
        if (get().drawerOpen) set({ drawerOpen: false, addFormTicker: null })
        else set({ drawerOpen: true, compareOpen: false })
      },
      requestAddPosition: (ticker) =>
        set({ drawerOpen: true, compareOpen: false, addFormTicker: ticker }),
      dismissAddForm: () => set({ addFormTicker: null }),

      // Compare drawer — mutual exclusion with portfolio.
      openCompare: () =>
        set({ compareOpen: true, drawerOpen: false, addFormTicker: null }),
      closeCompare: () => set({ compareOpen: false }),
      toggleCompare: () => {
        if (get().compareOpen) set({ compareOpen: false })
        else set({ compareOpen: true, drawerOpen: false, addFormTicker: null })
      },
    }),
    {
      name: 'erw:portfolio',
      partialize: (state) => ({ positions: state.positions }),
    },
  ),
)

// --- Pure P&L helpers ---
// Price data lives in TanStack Query's cache (§4). These take prices as input
// so API data never leaks into the Zustand store.

export type PositionPnL = {
  marketValue: number
  costValue: number
  pnl: number
  pnlPct: number
}

export const positionPnL = (position: Position, currentPrice: number): PositionPnL => {
  const marketValue = position.shares * currentPrice
  const costValue = position.shares * position.costBasis
  const pnl = marketValue - costValue
  const pnlPct = pnl / costValue
  return { marketValue, costValue, pnl, pnlPct }
}

export const portfolioPnL = (
  positions: Position[],
  priceByTicker: Map<string, number>,
): PositionPnL => {
  let marketValue = 0
  let costValue = 0
  for (const p of positions) {
    const price = priceByTicker.get(p.ticker)
    if (price === undefined) continue
    marketValue += p.shares * price
    costValue += p.shares * p.costBasis
  }
  const pnl = marketValue - costValue
  const pnlPct = costValue === 0 ? 0 : pnl / costValue
  return { marketValue, costValue, pnl, pnlPct }
}
