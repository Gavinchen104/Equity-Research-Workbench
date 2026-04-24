import {
  QueryCache,
  QueryClient,
  useInfiniteQuery,
  useQueries,
  useQuery,
} from '@tanstack/react-query'
import { toast } from 'sonner'
import type {
  MoversResponse,
  RelatedCompaniesResponse,
  SnapshotResponse,
  TickerDetailResponse,
  TickerListResponse,
} from '@/types/api'
import { MassiveApiError, massiveFetch } from './api'

export const queryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: (error) => {
      if (error instanceof MassiveApiError && error.status === 429) {
        toast.error('Rate limited — please wait a moment.', { id: 'rate-limit' })
      }
    },
  }),
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      gcTime: 30 * 60 * 1000,
      refetchOnWindowFocus: false,
      refetchOnMount: false,
      retry: (failureCount, error) => {
        if (error instanceof MassiveApiError && error.status === 429) return false
        return failureCount < 2
      },
    },
  },
})

export function useTickers(search: string) {
  const trimmed = search.trim()
  return useInfiniteQuery({
    queryKey: ['tickers', trimmed],
    queryFn: ({ pageParam }) =>
      massiveFetch<TickerListResponse>('/v3/reference/tickers', {
        type: 'CS',
        limit: 50,
        search: trimmed || undefined,
        cursor: pageParam,
      }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => {
      if (!lastPage.next_url) return undefined
      try {
        return new URL(lastPage.next_url).searchParams.get('cursor') ?? undefined
      } catch {
        return undefined
      }
    },
  })
}

export function useTickerDetail(ticker: string | undefined) {
  return useQuery({
    queryKey: ['ticker', ticker],
    queryFn: () =>
      massiveFetch<TickerDetailResponse>(`/v3/reference/tickers/${ticker}`),
    enabled: Boolean(ticker),
  })
}

// Batched detail fetches for the Compare view. Polygon's /v3/reference/tickers/{t}
// endpoint is single-ticker, so we parallelize via useQueries — N calls, stable
// hook order regardless of the tickers[] length.
export function useTickerDetails(tickers: string[]) {
  return useQueries({
    queries: tickers.map((ticker) => ({
      queryKey: ['ticker', ticker],
      queryFn: () =>
        massiveFetch<TickerDetailResponse>(`/v3/reference/tickers/${ticker}`),
      enabled: Boolean(ticker),
    })),
  })
}

export function useTickerSnapshot(ticker: string | undefined) {
  return useQuery({
    queryKey: ['snapshot', 'single', ticker],
    queryFn: () =>
      massiveFetch<SnapshotResponse>(
        '/v2/snapshot/locale/us/markets/stocks/tickers',
        { tickers: ticker },
      ),
    enabled: Boolean(ticker),
  })
}

export function usePortfolioSnapshot(tickers: string[], enabled = true) {
  const joined = [...tickers].sort().join(',')
  return useQuery({
    queryKey: ['snapshot', joined],
    queryFn: () =>
      massiveFetch<SnapshotResponse>(
        '/v2/snapshot/locale/us/markets/stocks/tickers',
        { tickers: joined },
      ),
    enabled: enabled && tickers.length > 0,
  })
}

export function useMarketSnapshot(tickers: string[]) {
  const joined = [...tickers].sort().join(',')
  return useQuery({
    queryKey: ['snapshot', 'market', joined],
    queryFn: () =>
      massiveFetch<SnapshotResponse>(
        '/v2/snapshot/locale/us/markets/stocks/tickers',
        { tickers: joined },
      ),
    enabled: tickers.length > 0,
    // Daily-cadence data: landing reads prevDay fields, which only change
    // after market close. Much longer stale window than the default 5 min.
    staleTime: 1000 * 60 * 60 * 6,
    gcTime: 1000 * 60 * 60 * 12,
  })
}

export function useRelatedCompanies(ticker: string | undefined) {
  return useQuery({
    queryKey: ['related', ticker],
    queryFn: () =>
      massiveFetch<RelatedCompaniesResponse>(
        `/v1/related-companies/${ticker}`,
      ),
    enabled: Boolean(ticker),
  })
}

export function useMovers(direction: 'gainers' | 'losers') {
  return useQuery({
    queryKey: ['movers', direction],
    queryFn: () =>
      massiveFetch<MoversResponse>(
        `/v2/snapshot/locale/us/markets/stocks/${direction}`,
      ),
  })
}
