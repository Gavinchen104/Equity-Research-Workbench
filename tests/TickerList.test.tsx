// Phase 6 — Ticker list (CLAUDE.md §6, §8).
// Four states must each render the right thing: loading → skeleton,
// empty → copy, error → retry, happy → rows.
// Selection clicks must update the ?selected URL param.

import { describe, expect, test, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useSearchParams } from 'react-router-dom'
import { MassiveApiError } from '@/lib/api'
import TickerList from '@/components/workbench/TickerList'

vi.mock('@/lib/queries', async () => {
  const actual =
    await vi.importActual<typeof import('@/lib/queries')>('@/lib/queries')
  return { ...actual, useTickers: vi.fn() }
})

import { useTickers } from '@/lib/queries'

const useTickersMock = vi.mocked(useTickers)

type TickersState = {
  data?: { pages: { results: ReturnType<typeof row>[] }[] }
  isLoading?: boolean
  error?: unknown
  refetch?: () => void
  fetchNextPage?: () => void
  hasNextPage?: boolean
  isFetchingNextPage?: boolean
}

function row(ticker: string, name: string) {
  return {
    ticker,
    name,
    market: 'stocks',
    locale: 'us',
    primary_exchange: 'XNAS',
    type: 'CS',
    active: true,
    currency_name: 'usd',
    last_updated_utc: '2026-04-23',
  }
}

function setUseTickers(state: TickersState) {
  // We cast because useInfiniteQuery's real return type has ~30 fields the
  // component doesn't touch; the mock only needs the ones it reads.
  useTickersMock.mockReturnValue({
    data: state.data,
    isLoading: state.isLoading ?? false,
    error: state.error ?? null,
    refetch: state.refetch ?? vi.fn(),
    fetchNextPage: state.fetchNextPage ?? vi.fn(),
    hasNextPage: state.hasNextPage ?? false,
    isFetchingNextPage: state.isFetchingNextPage ?? false,
  } as unknown as ReturnType<typeof useTickers>)
}

function Probe() {
  const [params] = useSearchParams()
  return <span data-testid="probe">{params.get('selected') ?? ''}</span>
}

function renderList(props: { query?: string; selected?: string | null }) {
  return render(
    <MemoryRouter initialEntries={['/workbench']}>
      <Routes>
        <Route
          path="/workbench"
          element={
            <>
              <TickerList
                query={props.query ?? ''}
                selected={props.selected ?? null}
              />
              <Probe />
            </>
          }
        />
      </Routes>
    </MemoryRouter>,
  )
}

describe('TickerList', () => {
  test('renders row skeletons while loading', () => {
    setUseTickers({ isLoading: true })
    const { container } = renderList({})
    // skeletons use bg-neutral-100 + animate-pulse; we match on the class.
    const skeletons = container.querySelectorAll('.animate-pulse')
    expect(skeletons.length).toBeGreaterThan(0)
  })

  test('renders the empty state with the search term when no matches', () => {
    setUseTickers({ data: { pages: [{ results: [] }] } })
    renderList({ query: 'zzzz' })
    expect(screen.getByText(/no matches for ['"]zzzz['"]/i)).toBeInTheDocument()
  })

  test('renders the rate-limit error state on 429', () => {
    setUseTickers({ error: new MassiveApiError(429, 'rate limited') })
    renderList({})
    expect(screen.getByText(/rate limited/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /try again/i })).toBeInTheDocument()
  })

  test('renders a row per result', () => {
    setUseTickers({
      data: {
        pages: [{ results: [row('AAPL', 'Apple Inc.'), row('MSFT', 'Microsoft')] }],
      },
    })
    renderList({})
    expect(screen.getByText('AAPL')).toBeInTheDocument()
    expect(screen.getByText('MSFT')).toBeInTheDocument()
    expect(screen.getByText('Apple Inc.')).toBeInTheDocument()
  })

  test('marks the selected row via aria-pressed', () => {
    setUseTickers({
      data: { pages: [{ results: [row('AAPL', 'Apple Inc.')] }] },
    })
    renderList({ selected: 'AAPL' })
    expect(screen.getByRole('button', { name: /AAPL/i })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  test('clicking a row writes ?selected=<ticker> to the URL', () => {
    setUseTickers({
      data: { pages: [{ results: [row('AAPL', 'Apple Inc.')] }] },
    })
    renderList({})
    fireEvent.click(screen.getByRole('button', { name: /AAPL/i }))
    expect(screen.getByTestId('probe')).toHaveTextContent('AAPL')
  })
})
