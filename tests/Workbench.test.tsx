// Phase 5 — Workbench shell + URL-driven state (CLAUDE.md §4, §6).
// The whole shell is a pass-through from the URL to its three children.
// We only need to prove one thing here: ?q and ?selected in the URL flow
// into what the list and detail panel render. Query hooks are stubbed so
// the test doesn't depend on network.

import { describe, expect, test, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes, useSearchParams } from 'react-router-dom'
import Workbench from '@/routes/Workbench'

vi.mock('@/lib/queries', async () => {
  const actual =
    await vi.importActual<typeof import('@/lib/queries')>('@/lib/queries')
  return {
    ...actual,
    useTickers: () => ({
      data: {
        pages: [
          {
            results: [
              {
                ticker: 'AAPL',
                name: 'Apple Inc.',
                market: 'stocks',
                locale: 'us',
                primary_exchange: 'XNAS',
                type: 'CS',
                active: true,
                currency_name: 'usd',
                last_updated_utc: '2026-04-23',
              },
              {
                ticker: 'MSFT',
                name: 'Microsoft Corp.',
                market: 'stocks',
                locale: 'us',
                primary_exchange: 'XNAS',
                type: 'CS',
                active: true,
                currency_name: 'usd',
                last_updated_utc: '2026-04-23',
              },
            ],
          },
        ],
      },
      isLoading: false,
      error: null,
      refetch: vi.fn(),
      fetchNextPage: vi.fn(),
      hasNextPage: false,
      isFetchingNextPage: false,
    }),
    useTickerDetail: (ticker: string | undefined) => ({
      data: ticker
        ? {
            results: {
              ticker,
              name: `${ticker} Inc.`,
              market: 'stocks',
              locale: 'us',
              primary_exchange: 'XNAS',
              type: 'CS',
              active: true,
              currency_name: 'usd',
            },
          }
        : undefined,
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    }),
    useTickerSnapshot: () => ({
      data: undefined,
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    }),
    usePortfolioSnapshot: () => ({
      data: undefined,
      isLoading: false,
      error: null,
      refetch: vi.fn(),
      isFetching: false,
    }),
  }
})

function UrlProbe() {
  const [params] = useSearchParams()
  return (
    <div data-testid="url-probe">{`q=${params.get('q') ?? ''}|selected=${params.get('selected') ?? ''}`}</div>
  )
}

function renderAt(path: string) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route
            path="/workbench"
            element={
              <>
                <Workbench />
                <UrlProbe />
              </>
            }
          />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('Workbench — URL-driven state', () => {
  test('shows empty detail state when ?selected is absent', () => {
    renderAt('/workbench')
    expect(
      screen.getByText(/select an equity to see its details/i),
    ).toBeInTheDocument()
  })

  test('renders detail content for the ticker in ?selected', () => {
    renderAt('/workbench?selected=AAPL')
    // Detail panel renders the ticker symbol as its heading
    expect(screen.getByRole('heading', { name: 'AAPL' })).toBeInTheDocument()
  })

  test('search input debounces typing into the ?q param', async () => {
    renderAt('/workbench')
    const input = screen.getByPlaceholderText(/search tickers/i)

    fireEvent.change(input, { target: { value: 'AAPL' } })

    // Before the debounce fires the URL is still clean.
    expect(screen.getByTestId('url-probe')).toHaveTextContent('q=|')

    await waitFor(
      () => {
        expect(screen.getByTestId('url-probe')).toHaveTextContent('q=AAPL|')
      },
      { timeout: 1000 },
    )
  })
})
