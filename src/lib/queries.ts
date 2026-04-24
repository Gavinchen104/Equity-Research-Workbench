import {
  QueryClient,
  useInfiniteQuery,
  useQuery,
} from '@tanstack/react-query'
import type {
  MoversResponse,
  SnapshotResponse,
  TickerDetailResponse,
  TickerListResponse,
} from '@/types/api'
import { MassiveApiError, massiveFetch } from './api'

export const queryClient = new QueryClient({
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

export function usePortfolioSnapshot(tickers: string[]) {
  const joined = [...tickers].sort().join(',')
  return useQuery({
    queryKey: ['snapshot', joined],
    queryFn: () =>
      massiveFetch<SnapshotResponse>(
        '/v2/snapshot/locale/us/markets/stocks/tickers',
        { tickers: joined },
      ),
    enabled: tickers.length > 0,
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
