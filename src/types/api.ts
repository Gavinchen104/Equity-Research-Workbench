// Hand-written types for the api.polygon.io (Massive) endpoints we consume.
// Only the fields we actually render are typed; the rest are left off so
// schema drift on unused fields doesn't break the build.

export type TickerListItem = {
  ticker: string
  name: string
  market: string
  locale: string
  primary_exchange: string
  type: string
  active: boolean
  currency_name: string
  last_updated_utc: string
}

export type TickerListResponse = {
  results: TickerListItem[]
  status: string
  request_id: string
  count: number
  next_url?: string
}

export type TickerDetail = {
  ticker: string
  name: string
  market: string
  locale: string
  primary_exchange: string
  type: string
  active: boolean
  currency_name: string
  description?: string
  homepage_url?: string
  list_date?: string
  market_cap?: number
  total_employees?: number
  sic_description?: string
  share_class_shares_outstanding?: number
  weighted_shares_outstanding?: number
  branding?: {
    logo_url?: string
    icon_url?: string
  }
  address?: {
    address1?: string
    city?: string
    state?: string
    postal_code?: string
  }
}

export type TickerDetailResponse = {
  results: TickerDetail
  status: string
  request_id: string
}

export type SnapshotBar = {
  o: number
  h: number
  l: number
  c: number
  v: number
  vw: number
}

export type SnapshotQuote = {
  ticker: string
  todaysChange: number
  todaysChangePerc: number
  updated: number
  day: SnapshotBar
  prevDay: SnapshotBar
  min?: SnapshotBar & { av: number; t: number }
}

export type SnapshotResponse = {
  tickers: SnapshotQuote[]
  status: string
  count?: number
  request_id?: string
}

export type MoversResponse = {
  tickers: SnapshotQuote[]
  status: string
  request_id?: string
}

export type AggregateBar = {
  o: number
  h: number
  l: number
  c: number
  v: number
  vw: number
  t: number
  n: number
}

export type AggregateResponse = {
  ticker: string
  queryCount: number
  resultsCount: number
  adjusted: boolean
  results?: AggregateBar[]
  status: string
  request_id: string
}

// /v1/related-companies/{ticker} — our proxy for "competitors".
// Polygon returns a list of {ticker} objects; we care only about the ticker.
export type RelatedCompany = {
  ticker: string
}

export type RelatedCompaniesResponse = {
  results?: RelatedCompany[]
  status: string
  request_id: string
  ticker?: string
}
