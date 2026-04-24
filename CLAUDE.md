# CLAUDE.md — EquityPro

**Non-negotiables:** React + TypeScript. Beyond that, the stack below is deliberate.

---

## 1. What we're building

A two-page web app for exploring equities and managing a research portfolio.

**Page 1 — Landing page.** Marketing-style entry point that feels connected to the product, not a detached splash. Includes a live data widget pulling from the same API layer as the workbench.

**Page 2 — Research workbench.** The core product. Users can browse/search equities, view meaningful detail, and manage a portfolio with shares + cost basis + live P&L.

This is graded on four axes, in roughly this order of weight:

1. **Design taste** (~35–40%) — typography, spacing, hierarchy, restraint, considered states
2. **State management** (~20%) — where state lives and why, persistence, URL-driven filters
3. **Engineering judgment** (~20%) — appropriate (not over-) engineering, async handling, structure
4. **Product thinking** (~20%) — what was built, what was cut, what was prioritized

Every decision below serves these axes. When in doubt, re-read this list.

---

## 2. The Stack (locked)

| Layer | Choice | Why |
|---|---|---|
| Build tool | Vite | Fastest setup, zero config |
| Framework | React 18 + TypeScript | Spec requirement |
| Styling | Tailwind CSS | Fast iteration, what shadcn expects |
| Components | shadcn/ui | Copy-paste, owned code, accessible via Radix |
| Icons | Lucide | shadcn default, clean |
| Data fetching | TanStack Query v5 | Caching, stale-while-revalidate, loading/error primitives |
| Client state | Zustand + `persist` middleware | Tiny, localStorage sync in 3 lines |
| Routing | React Router v6 | `useSearchParams` for URL-driven filter state |
| Fonts | Geist (UI) + Geist Mono (numbers) | Via `@fontsource-variable/geist` and `@fontsource-variable/geist-mono` |
| Toasts | `sonner` | Portfolio add/remove feedback |
| Deployment | Vercel | Free edge functions for API key proxy |

**Do NOT add:** Redux, Material UI, Chakra, Emotion, styled-components, moment, lodash, axios, react-hook-form (overkill for our forms), custom abstractions over shadcn primitives.

**Do NOT add charts unless in the final 30 min as a polish pass.** Recharts is the only acceptable option if we do.

---

## 3. Design tokens (the contract)

These live in `tailwind.config.ts` and are the ONLY colors, sizes, and spacing values used in the app. No ad-hoc values. No `text-[17px]`. No `#abc123`.

### Typography

```ts
fontFamily: {
  sans: ['"Geist Variable"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
  mono: ['"Geist Mono Variable"', 'ui-monospace', 'monospace'],
}
```

**Allowed sizes:**
- `text-xs` (12px) — metadata, table column headers, timestamps
- `text-sm` (14px) — table body text, secondary UI
- `text-base` (16px) — default body
- `text-lg` (18px) — card titles, section subheads
- `text-2xl` (24px) — page section headers
- `text-4xl` (36px) — hero / page title

**Allowed weights:** `font-normal` (400), `font-medium` (500), `font-semibold` (600). No bold (700) except in extreme cases.

**Mono usage rule (ENFORCE STRICTLY):**
Mono is ONLY for: prices, percentages, volumes, ticker symbols, CUSIPs, dates-as-data.
Mono is NEVER for: navigation, labels, body copy, headlines, button text, captions, eyebrows.

If you catch yourself using mono on a non-numeric element, stop and switch to sans.

### Color palette

Light theme only. No dark mode (scope cut).

```ts
// Extend Tailwind's default neutrals as the base
// Brand accent: warm amber
colors: {
  accent: {
    50:  '#fffbeb',
    100: '#fef3c7',
    500: '#f59e0b',  // hover
    600: '#d97706',  // primary CTA
    700: '#b45309',  // active
  },
  // Semantic (data-only, NEVER CTAs):
  positive: {
    600: '#059669',  // emerald-600
    50:  '#ecfdf5',
  },
  negative: {
    600: '#dc2626',  // red-600
    50:  '#fef2f2',
  }
}
```

**Color rules:**
- `accent-600` is for CTAs, primary buttons, brand moments, active nav states. Nothing else.
- `positive-600` / `negative-600` are for price changes ONLY. Never for buttons, borders, or text hierarchy.
- Neutrals (`neutral-50` through `neutral-900`, Tailwind default) do 90% of the work.
- No gradients anywhere.
- Borders: `border-neutral-200` default, `border-neutral-300` for emphasis. Never `border-black`.
- Backgrounds: `bg-white` for content, `bg-neutral-50` for subtle separation, `bg-neutral-100` for page chrome.

### Spacing

Tailwind default (4px increments). Use these values and no others:
- `2` (8px), `3` (12px), `4` (16px), `6` (24px), `8` (32px), `12` (48px), `16` (64px)

No `p-5`, `p-7`, `p-9`. Pick a scale and stick to it.

### Radius

- `rounded-md` (6px) for inputs, buttons, small cards
- `rounded-lg` (8px) for cards, panels
- `rounded-xl` (12px) for hero elements only
- Never `rounded-full` except on avatars / status dots / icon buttons

### Shadows (use sparingly)

- `shadow-sm` for cards that need lift
- `shadow-md` for drawers / modals
- Never `shadow-lg` or above. Restraint.

---

## 4. State architecture (answer the "where and why" question)

This table is the canonical answer. Copy it verbatim into the README.

| State | Lives in | Why |
|---|---|---|
| Search input value | Component `useState` in `SearchBar` | Ephemeral, tied to single component; synced to URL on debounce |
| Active filters (search query, type filter, selected ticker, compare basket) | URL query params via `useSearchParams` | Shareable, back-button works, survives navigation |
| Portfolio holdings (ticker + shares + cost basis) | Zustand store with `persist` middleware → localStorage | Needed across routes, must survive reload, small single-user dataset |
| Portfolio drawer open/closed, Compare drawer open/closed | Zustand (transient UI slices) | Shared across routes, doesn't need URL; compare basket itself stays in URL, only the drawer's open state is ephemeral |
| API responses (tickers list, ticker details, snapshots) | TanStack Query cache | Server data, needs caching + background refetch + dedup |
| UI local state (hover, focus, form drafts) | Component `useState` | Ephemeral, no reason to lift |

**Rules:**
- Portfolio state is NEVER fetched from an API. It lives in localStorage via Zustand.
- API data is NEVER stored in Zustand. It lives in TanStack Query's cache only.
- Filter state is NEVER in Zustand. It lives in the URL.
- If you're reaching for Context, stop — use Zustand or URL state instead.

---

## 5. API strategy (the rate-limit reality)

**Endpoint:** `https://api.polygon.io` (Massive is the rebrand; hostname is still polygon.io)

**Key:** `pmdZqRBpVpccUeHLp8wPKx0tysqqhohp`

**Rate limit:** 5 requests/minute on free tier. This is the #1 technical constraint.

### Endpoints we use

| Endpoint | Purpose | Used in |
|---|---|---|
| `/v3/reference/tickers?type=CS&limit=50` | List common stocks | Workbench list |
| `/v3/reference/tickers/{ticker}` | Company detail (name, market cap, employees, SIC, HQ, list date) | Detail panel, Compare view |
| `/v1/related-companies/{ticker}` | "Commonly analyzed alongside" tickers — our proxy for competitors | Detail panel context section |
| `/v2/snapshot/locale/us/markets/stocks/tickers?tickers=AAPL,MSFT,...` | Batch quotes | Portfolio prices + Compare view (single call for all columns) |
| `/v2/snapshot/locale/us/markets/stocks/{gainers\|losers}` | Top movers | Landing page live widget |
| `/v2/aggs/ticker/{ticker}/range/1/day/{from}/{to}` | Daily OHLC | Optional sparkline |

**No supplier/customer/supply-chain data** is available from Polygon's free tier. That dimension was scoped out — we don't fake it.

### Caching strategy (critical)

In TanStack Query's `QueryClient`:

```ts
defaultOptions: {
  queries: {
    staleTime: 5 * 60 * 1000,       // 5 min — don't refetch on focus
    gcTime: 30 * 60 * 1000,         // 30 min — keep in memory
    refetchOnWindowFocus: false,     // critical: we will hit rate limit otherwise
    refetchOnMount: false,
    retry: (failureCount, error) => {
      if (error.status === 429) return false; // don't retry rate limits
      return failureCount < 2;
    }
  }
}
```

### Debouncing

Search input: 300ms debounce before triggering API call. Use `useDebouncedValue` or equivalent.

### Batching

Portfolio price fetch: ONE call for all holdings via the batch snapshot endpoint. Never fetch per-ticker in a loop.

### Error handling

- 429 (rate limit): show a toast "Rate limited — please wait a moment" + surface a retry button in the affected component. Do NOT auto-retry.
- 404 (ticker not found): treat as empty state, not error.
- 500 / network: show inline error with retry button.
- Offline: banner at top, detected via `navigator.onLine`.

### Edge function proxy (the 20-min investment)

Create `api/massive.ts` as a Vercel Edge Function. Proxies all requests to `api.polygon.io`, injects the API key from an env var, and adds basic edge caching (30s) for snapshot endpoints. This:

1. Hides the API key from the client bundle
2. Reduces rate-limit pressure via cache
3. Demonstrates production-aware engineering in the README

Env var: `MASSIVE_API_KEY`. Set in Vercel dashboard. Do NOT commit the key to git.

---

## 6. Routes and layout

Two routes:

- `/` — Landing page
- `/workbench` — Research workbench (with URL params for search, selected ticker, and compare basket)

### Landing page structure

```
<Header />                     (logo + nav to workbench)
<Hero />                       (headline, subhead, single CTA → /workbench)
<MarketOverview />             (indices strip + sector bars — the "connected" moment)
<Footer />                     (minimal: copyright + tiny data attribution)
```

ONE CTA. NOT two. Not three feature cards at the bottom — those got cut.

Headline must be confident, not hedgy. Not "Equity Research Platform." Current copy: "Research US equities with real-portfolio P&L tracking." CTA: "Launch Workbench →".

`<MarketOverview />` contents (§9 file: `MarketOverview.tsx`):
- **Session header** — "Market overview" title, session date (e.g. "Fri, Dec 13") + window ("9:30 AM – 4:00 PM ET") on the right, one-line caveat beneath: "Open-to-close moves from the most recent completed US trading session. Values update once per day after market close." Date is computed client-side (ET weekday with weekend skip; holiday skew is a known limitation — swap in polygon's `/v1/marketstatus/upcoming` if it matters).
- **Major indices** — 4-card strip for SPY (S&P 500), QQQ (Nasdaq), DIA (Dow), IWM (Russell 2000). Each card links to `/workbench?selected=TICKER`.
- **Sector performance** — 11-row horizontal bar chart for the SPDR sector ETFs (XLK, XLC, XLF, XLV, XLI, XLP, XLU, XLE, XLB, XLRE, XLY). Rows sort by daily change descending; diverging bars (positive green extending right from center, negative red extending left) scaled to `max(|change|)`.

**Daily-cadence data.** Both the price and the "daily change" come from the snapshot's `prevDay` fields, which represent the most recent *completed* trading session:
- Price shown = `prevDay.c` (session close)
- Daily change = `(prevDay.c - prevDay.o) / prevDay.o` (session open-to-close move)

Because `prevDay` only advances at market close, the numbers on the landing page are stable for a full trading day and every user sees the same figures regardless of visit time. `useMarketSnapshot` uses `staleTime: 6h` / `gcTime: 12h` to match this cadence (overrides the global 5-min default).

All 15 tickers fetch in ONE batched `/v2/snapshot/…/tickers?tickers=…` call via `useMarketSnapshot`. Falls inside the 5 req/min limit even on page refresh, and the edge function's 30s `s-maxage` cache on snapshot endpoints soaks repeat visits.

### Workbench layout (desktop-first; we're not responsive-heavy)

```
+--------------------------------------------------+
| Header (logo, search, portfolio button)          |
+-------------------+------------------------------+
|                   |                              |
| Ticker list       | Ticker detail panel          |
| (left, ~360px)    | (right, fills remaining)     |
| - Search          |                              |
| - Filter chips    | - Header (ticker, name, $)   |
| - Virtualized     | - Change %                   |
|   list of rows    | - Stats grid                 |
| - Pagination      | - Description                |
|                   | - "Add to portfolio" button  |
|                   |                              |
+-------------------+------------------------------+

                    +--------------------------------+
                    | Portfolio drawer (right slide) |
                    | Triggered by header button     |
                    | Overlays content, ~480px wide  |
                    +--------------------------------+
```

**Empty state on detail panel:** "Select an equity from the list" with a subtle icon.

### Detail panel structure (background context)

Beyond the price/stats grid and description, the detail panel renders two context sections that make an equity feel like a *company*, not just a ticker:

1. **Background** — sector (from `sic_description`), headquarters (city, state from `address`), employees (`total_employees`), IPO year (`list_date`), website (`homepage_url`). 4-5 definition list rows, mono only on numeric values.
2. **Related companies** — up to ~6 ticker pills from `/v1/related-companies/{ticker}`. Clicking a pill navigates to `?selected=<ticker>` on the same page (instant deep-link, no API cost beyond what's already cached). This is our competitor proxy since Polygon has no supplier data.

If either endpoint errors or returns nothing, hide the section entirely — do not render "No data available" cards.

### Compare drawer (part of the workbench)

Compare lives **inside** `/workbench` — not on a separate route. Users pick tickers while browsing the detail panel and see them side-by-side in a right-slide drawer, so the comparison context is immediately next to the decision (adding to portfolio, switching selection, etc.).

```
+-------------------------------------------------------+
| Header (logo, search, Compare (n), Portfolio (n))     |
+-------------------+-----------------------------------+
|                   |                                   |
| Ticker list       | Ticker detail panel               |
|                   | ...                               |
|                   | [Add to portfolio] [Add to compare]
+-------------------+-----------------------------------+

                    +--------------------------------+
                    | Compare drawer (right slide)   |
                    | Triggered by header button or  |
                    | "Add to compare" from detail.  |
                    | Overlays content, ~760px wide. |
                    |                                |
                    | Add ticker: [____]   2 of 4    |
                    |                                |
                    | +------+--------+--------+     |
                    | |      | AAPL ✕ | MSFT ✕ |     |
                    | | Price| $180   | $410   |     |
                    | | Today| +0.52% | -0.12% |     |
                    | | ...  |        |        |     |
                    | +------+--------+--------+     |
                    +--------------------------------+
```

**Rules:**
- Max 4 tickers (API budget: 1 snapshot batch + up to 4 detail calls = 5 calls, at the rate-limit ceiling).
- Basket lives in `?compare=AAPL,MSFT,NVDA` — separate from `?selected=`; URL-driven, shareable, back-button works.
- Drawer open/closed is a transient UI slice on the portfolio store (`compareOpen`), mutually exclusive with the portfolio drawer (both right-slide, don't stack).
- Empty basket in an open drawer: "Your compare basket is empty. Pick up to 4 tickers to see price, market cap, sector, and more side by side."
- Single-ticker state: allow it (just renders one column) but the hint stays visible.
- Unknown ticker (404): render the column with "—" across all rows; don't block the others.
- Over-capacity attempts (5th add): sonner toast "Max 4 tickers in compare — remove one to add another."
- Rows: Price, Today's change, Market Cap, Day's Range, Sector, Employees, Listed year. Mono on all values, sans on row labels.

---

## 7. Portfolio mechanics

A position has:
```ts
type Position = {
  ticker: string;         // primary key
  shares: number;         // > 0
  costBasis: number;      // USD per share, > 0
  addedAt: string;        // ISO datetime
}
```

### Actions

- **Add:** from detail panel. Opens a small inline form in the drawer with shares + cost basis inputs. Validates both > 0. On submit, upserts (if ticker exists, merge the shares using weighted-average cost basis).
- **Edit:** click a position in the drawer → inline edit shares + cost basis.
- **Remove:** "Remove" button in the position row. Removal is immediate; a plain sonner toast confirms ("Removed {ticker}"). No undo — cut per §14.

### Calculations

For each position, display:
- Current price (from batched snapshot)
- Market value (`shares × currentPrice`)
- Cost value (`shares × costBasis`)
- Unrealized P&L absolute (`marketValue − costValue`)
- Unrealized P&L % (`(marketValue − costValue) / costValue`)
- Today's change (from snapshot)

Portfolio totals at the top of the drawer:
- Total market value
- Total cost basis
- Total unrealized P&L ($ and %)
- Today's change across portfolio

All numbers in mono. Right-aligned. Green for positive, red for negative, neutral-700 for zero.

### Formatting

Use `Intl.NumberFormat` everywhere. Helper lives in `src/lib/format.ts`:

```ts
export const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
export const pct = new Intl.NumberFormat('en-US', { style: 'percent', minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 2 });
```

Never format numbers inline with `toFixed()` or string concatenation.

---

## 8. Empty, loading, and error states (graded)

Every data-fetching boundary needs all four states: happy, loading, empty, error.

### Loading — skeletons, not spinners

Use shadcn's `<Skeleton />`. Match the shape of the real content. Examples:

- List row skeleton = 4 rectangles matching ticker / name / price / change layout
- Detail panel skeleton = header rectangle + 3x2 stats grid of rectangles + 3 lines for description
- Portfolio row skeleton = same shape as a real position row

Spinners are acceptable ONLY on button loading states (add-to-portfolio button during POST, etc.).

### Empty states — human copy, subtle icon

- Empty portfolio: *"Your portfolio is empty. Add an equity from the list to start tracking positions."*
- No search results: *"No matches for '{query}'. Try a ticker symbol or company name."*
- No detail selected: *"Select an equity to see its details."*

One sentence. Second person. Tell them what to do next. No exclamation marks.

### Error states — recovery-focused

Structure: short headline + one-line explanation + retry button.

- Generic API failure: *"Couldn't load this right now. {Retry button}"*
- Rate limit: *"Rate limited — wait a moment. {Retry button}"* (shown inline, plus a toast)
- Ticker not found: treat as empty, not error. *"No equity matches '{query}'."*

Never show raw error messages, stack traces, or HTTP status codes to users.

---

## 9. File structure

Keep it flat. Don't pre-abstract.

```
src/
├── main.tsx                    # Entry, router setup
├── App.tsx                     # Layout shell, Toaster mount
├── routes/
│   ├── Landing.tsx
│   └── Workbench.tsx
├── components/
│   ├── ui/                     # shadcn components (generated)
│   ├── landing/
│   │   ├── Hero.tsx
│   │   ├── MarketOverview.tsx
│   │   └── Footer.tsx
│   ├── workbench/
│   │   ├── TickerList.tsx
│   │   ├── TickerListRow.tsx
│   │   ├── TickerDetail.tsx
│   │   ├── StatGrid.tsx
│   │   ├── BackgroundSection.tsx   # sector, HQ, employees, IPO, website
│   │   ├── RelatedCompanies.tsx    # pills linking to ?selected=<ticker>
│   │   ├── CompareDrawer.tsx       # right-slide sheet, URL-driven basket
│   │   ├── CompareTable.tsx        # side-by-side rows table
│   │   ├── CompareTickerInput.tsx  # uppercase+dedupe add input
│   │   ├── PortfolioDrawer.tsx
│   │   ├── PortfolioRow.tsx
│   │   ├── PortfolioTotals.tsx
│   │   └── AddPositionForm.tsx
│   └── shared/
│       ├── Header.tsx
│       ├── SearchBar.tsx
│       ├── EmptyState.tsx
│       └── ErrorState.tsx
├── lib/
│   ├── api.ts                  # fetch wrapper, endpoints
│   ├── compare.ts              # useCompare() — URL-driven basket, max 4
│   ├── format.ts               # Intl formatters
│   ├── queries.ts              # TanStack Query hooks
│   └── utils.ts                # cn(), misc
├── store/
│   └── portfolio.ts            # Zustand store (positions + drawer UI slices)
├── types/
│   └── api.ts                  # Massive API response types
└── styles/
    └── globals.css

api/
└── massive.ts                  # Vercel Edge Function proxy
```

**Rules:**
- No `hooks/` folder with custom hooks wrapping TanStack Query hooks. Call `useQuery` directly in components or inline in `queries.ts`.
- No `context/` folder. We don't use Context.
- No `constants/` folder. Inline constants where they're used unless shared.
- No barrel `index.ts` files. Import directly from source.

---

## 10. Coding conventions

**TypeScript:**
- `strict: true`. No `any` except at API boundaries (and typed the moment data enters the app).
- Prefer `type` over `interface` unless extending.
- Use `zod` for API response validation only if time permits — otherwise hand-written types.

**React:**
- Function components only. No classes.
- No `React.FC`. Use `(props: Props) => ...`.
- Props typed inline for small components, as a `type` for anything with 3+ props.
- `useMemo` / `useCallback` ONLY when there's a demonstrable render problem. Do not prematurely memoize.

**Styling:**
- Tailwind utility classes only. No `styled-components`, no CSS modules, no inline `style={}` except for dynamic values (e.g., progress bar width).
- Use the `cn()` helper from `lib/utils.ts` for conditional classes.
- Don't extract tiny style combinations into variables — let Tailwind verbosity live in JSX.

**Imports:**
- Path alias: `@/` → `src/`
- Group: external → `@/lib`, `@/store`, `@/types` → `@/components` → relative
- Sort within groups alphabetically

**Comments:**
- Code should read itself. Comments only where intent isn't obvious.
- TODO comments ARE allowed and encouraged — reviewers look at these as evidence of self-awareness.

---

## 11. Tests

Vitest + React Testing Library, jsdom env. Run with `npm test` (CI mode) or `npm run test:watch` (local).

Strategy: **pure logic gets unit tests; React components are tested at the seam where state decisions happen — URL ↔ component, store ↔ component, query hook ↔ component**. Mock the query layer (`vi.mock('@/lib/queries', …)`) rather than the network, so tests don't depend on fetch behavior.

All tests live under `tests/` at the repo root (flat — no subfolders). Tests import source via the `@` alias; the Vercel edge function is the one exception, imported as `../api/massive`.

| Phase | File | What we assert |
|---|---|---|
| 1 | `tests/App.test.tsx` | App mounts with providers; both routes render; sonner Toaster is present |
| 2 | `tests/massive.test.ts` | Non-GET → 405; missing env → 500; `/api/massive` prefix strip; client `apikey` dropped; `Authorization: Bearer` set; snapshot cache-control vs. no-store; upstream status propagates |
| 3 | `tests/api.test.ts`, `tests/format.test.ts` | `massiveFetch` URL shape + error behavior (incl. non-JSON error bodies); `Intl` formatter shapes |
| 4 | `tests/portfolio.test.ts` | Add / edit / remove; **weighted-average cost basis on re-add**; drawer + add-form UI slices; `persist` writes positions and strips transient state; `positionPnL` + `portfolioPnL` math incl. partial-price edge case |
| 5 | `tests/Workbench.test.tsx` | `?selected` drives the detail panel; empty state without it; **SearchBar debounces typed input into `?q`** |
| 6 | `tests/TickerList.test.tsx` | All four states (loading skeleton, empty copy, 429 error + retry, rendered rows); selection click writes `?selected` |
| 7 | `tests/TickerDetail.test.tsx` | Empty state with no ticker; header + stats grid render with data; Background section renders (sector, HQ, employees); Related companies pills render and clicking one changes `?selected`; "Add to portfolio" primes the store; **"Add to compare" puts the ticker in `?compare=` and opens the compare drawer** |
| 8 | `tests/PortfolioDrawer.test.tsx` | Hidden when closed; empty-portfolio copy; row per holding; total market value math; remove-row removes from the store |
| 9 | `tests/CompareDrawer.test.tsx` | Hidden when `compareOpen` is false; empty-basket copy when open + no `?compare`; column per ticker with price/today/mcap rows; per-column ✕ removes from `?compare`; add-ticker input appends (uppercased); input disabled at `MAX_COMPARE` |

Setup and polyfills live in `tests/setup.ts` — wired in via `vite.config.ts`.

**Rules:**
- Don't assert exact Intl-formatted glyphs (`$`, commas, non-breaking spaces vary across Node ICU builds). Match on shape: presence of `$`, `%`, `B`/`M` suffixes, `+`/`-` signs.
- Mock `@/lib/queries`, not `fetch`. The component contract is "state object in, render out" — the network is the API layer's concern.
- Reset the Zustand store in `beforeEach` (`usePortfolio.setState(...)`) — it's a module-level singleton and state leaks between tests.
- Use `fireEvent` over `userEvent` when testing debounced/timer behavior; userEvent + fake timers together is a known footgun.
- jsdom's `localStorage` is stubbed out by `tests/setup.ts` (in-memory impl) because the bundled jsdom ships a broken one.

---

## 12. Commit strategy

Spec says "we may look at commit history." Commit behavior matters.

- Small, focused commits. One logical unit per commit.
- Real commit messages. Not "wip", "stuff", "fix". Use imperative mood: "Add portfolio drawer skeleton", "Wire search to URL params", "Fix P&L calc when cost basis is zero".
- Commit after each meaningful milestone, not at the end.
- It's fine if commit history reveals AI-assisted workflow — the goal is authentic, not hidden.

---

## 13. Build order (time-boxed)

| Phase | Time | Deliverable |
|---|---|---|
| 0. Already done | — | Alignment, CLAUDE.md, API verified |
| 1. Scaffold | 15 min | Vite + Tailwind + shadcn init + design tokens in config + fonts loaded |
| 2. Edge function proxy | 20 min | Deployed working proxy, env var set |
| 3. API layer | 25 min | `lib/api.ts` + `lib/queries.ts` + types + TanStack Query provider |
| 4. Portfolio store | 15 min | Zustand + persist + P&L selectors |
| 5. Workbench shell | 20 min | Layout, header, empty panels wired to URL state |
| 6. Ticker list | 30 min | Search + debounce + list + row + pagination + skeleton + empty |
| 7. Ticker detail | 25 min | Detail panel + stats grid + "Add to portfolio" flow |
| 8. Portfolio drawer | 35 min | Drawer + rows + totals + add/edit/remove + P&L |
| 9. Landing page | 30 min | Hero + live movers widget + footer |
| 10. Context + compare | 50 min | Background section + Related companies on detail panel + Compare drawer inside `/workbench` (URL-driven basket via `?compare=`) |
| 11. Polish pass | 25 min | Empty/loading/error states, sonner toasts, microcopy, spacing pass |
| 12. Deploy + README | 20 min | Vercel deploy, README with decisions/tradeoffs/cuts |
| **Total** | **~4h50m** | Past budget — see §15 cut list |

If you fall behind, cut from the bottom of section 15 first.

---

## 14. What to build vs. what NOT to build

### Build these (core)
- Everything in section 13, phases 1–12
- All empty/loading/error states for all data boundaries
- URL-driven search, selected ticker, and compare ticker set
- Portfolio persistence across reload
- Edge function proxy with env var
- Deployed link + README

### Do NOT build (out of scope)
- User authentication / accounts
- Multi-user portfolios
- Real-time WebSocket updates
- News feed (too many API calls)
- Options / crypto / forex data
- Dark mode
- Mobile responsive design (desktop-first is fine; note it in README)
- Multi-portfolio management
- Import/export CSV
- Price alerts / notifications
- **Multi-ticker** *charts* (the Compare drawer is now in scope, but ONLY as a table — no overlay charts)
- A standalone `/compare` route — Compare lives inside `/workbench` as a drawer so the decision context (adding to portfolio, switching selection) stays one click away
- Supplier / customer / supply-chain data (not in Polygon's free tier; don't fake it)
- Historical performance charts for the whole portfolio
- Watchlists separate from portfolio
- Per-position notes
- Keyboard shortcut system
- Dashboard customization

If you catch yourself building something on this list, stop.

---

## 15. Cut list 

1. Sparkline chart on detail view
2. Sector filter chips on list
3. Market overview (indices + sector bars) on landing (replace with static teaser if cut)
4. Edit-in-place for portfolio positions (keep add + remove only)
5. Weighted-average cost basis on upsert (replace with "already in portfolio" prevention)
6. ~~Undo toast on remove~~ — **CUT.** Remove is immediate with a plain confirmation toast.
7. Market status indicator
8. Compare-view "Add ticker" autocomplete (plain text input is fine)
9. Related-companies section on detail (if `/v1/related-companies/` rate-limits persistently, ship detail without it)

Never cut:
- Empty/loading/error states
- Portfolio persistence
- URL filter state
- Edge function proxy
- The README

---

## 16. Prompting this file

When starting a new Claude Code / Cursor session in this repo:

> "Read CLAUDE.md end-to-end before responding. Acknowledge the stack, design tokens, and state architecture in one sentence each, then ask what I want to build next."

When asking for a new component:

> "Build X. Follow CLAUDE.md's design tokens and file structure. No new dependencies. Use mono only for numbers. Include loading/empty/error states."

When something feels off:

> "Does this violate anything in CLAUDE.md? List violations before proposing fixes."

---

