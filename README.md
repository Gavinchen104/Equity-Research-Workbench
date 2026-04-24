# Equity Research Workbench

A lightweight, research-first alternative to Bloomberg-style equity tools. Browse US common stocks, track positions with live P&L, and compare tickers side-by-side — all without a login.

**Live demo:** https://equity-research-workbench.vercel.app
**Stack:** React 18 + TypeScript + Vite + Tailwind + TanStack Query + Zustand

---

## Quickstart

```bash
# 1. Install
npm install

# 2. Configure the API proxy (key is used server-side only)
echo "MASSIVE_API_KEY=<your key>" > .env.local

# 3. Run
npx vercel dev      # http://localhost:3000 — Vite + edge proxy together
# or
npm run dev         # http://localhost:5173 — Vite only; /api/massive/* will 404
```

Use `vercel dev` for anything that touches live data. `npm run dev` is fine for pure UI iteration.

### Routes

- `/` — Landing with a live top-movers widget that pulls from the same API layer as the app itself
- `/workbench` — Ticker list + detail panel + portfolio drawer + comparing stocks

---

## Where state lives

The one answer to "where does each piece of state live and why," locked early and honored throughout:

| State | Lives in | Why |
|---|---|---|
| Search input value | Component `useState` in `SearchBar` | Ephemeral, tied to a single component; synced to URL on 300ms debounce |
| Active filters (search query, selected ticker) | URL params via `useSearchParams` | Shareable, back-button works, survives navigation |
| Portfolio holdings (ticker + shares + cost basis) | Zustand with `persist` → localStorage | Needed across routes, must survive reload, small single-user dataset |
| Portfolio drawer open/closed + add-form prefill | Zustand (session-only, not persisted) | Shared across routes, doesn't need URL |
| API responses (tickers, detail, snapshots, movers) | TanStack Query cache | Server data — needs caching, dedup, background refetch |
| UI local state (hover, edit-mode, form drafts) | Component `useState` | Ephemeral, no reason to lift |

**Invariants this enforces:**
- Portfolio state is *never* fetched from an API — it lives only in localStorage via Zustand.
- API data is *never* stored in Zustand — it lives only in TanStack Query's cache.
- Filter state is *never* in Zustand — it lives only in the URL.
- No React Context anywhere.

The P&L helpers (`positionPnL`, `portfolioPnL`) are pure functions that take prices as an argument, so the Zustand store and the Query cache never bleed into each other.

---

## Key engineering decisions

### Vercel Edge Function proxy (`api/massive.ts`)

Every Massive API call goes through `/api/massive/*`, which:
- Injects the API key server-side — it never ships in the client bundle
- Adds 30s shared-edge cache on snapshot endpoints to soften the 5 req/min free-tier limit
- Strips any client-side `?apiKey=` override (defensive)
- Rejects non-`GET` methods with 405

The alternative — a `VITE_MASSIVE_API_KEY` env var — would inline the key into every browser bundle. Even for a take-home, that's a habit worth not forming.

The edge function has its own `tsconfig.api.json` with `types: ["node"]` so it can use Node types without polluting the React app's build.

### Error handling is recovery-focused, not catastrophic

- `429` never auto-retries (the 5 req/min budget is the top constraint); a global `QueryCache.onError` fires one sonner toast ("Rate limited — please wait a moment.") with a stable id so concurrent 429s show a single toast.
- `404` on a ticker is treated as an empty state ("No details for '{TICKER}'."), not an error.
- Generic network / 500 shows an inline `ErrorState` with a retry button.
- Offline is detected via `navigator.onLine` + `online`/`offline` events and surfaces a persistent banner at the top.

### React 18 and Tailwind 3 — both deliberate

React Router 7 and TanStack Query 5 both support React 19, but 18's ecosystem is where things are most stable today. Tailwind 3 keeps the design-token contract in a TypeScript config (v4 moved it into CSS via `@theme`) and plays cleanly with a shadcn setup.

shadcn components are installed manually into `src/components/ui/` — owned code, no runtime dependency on a framework, easy to audit.

---

## Design decisions

### One typography rule

- **Geist Variable (sans)** for everything that is UI chrome: nav, labels, headlines, body copy, button text
- **Geist Mono Variable** *only* for data: prices, percentages, volumes, ticker symbols, dates-as-data

A numeric label that's still chrome (e.g., the portfolio count badge) stays in sans. This one rule is the most visible design choice in the app — it's what makes the surface feel like a research tool.

### Restrained palette

- A warm amber accent (`accent-600`) is the only brand color, used *only* for CTAs and primary buttons — nothing else
- Emerald (`positive-600`) and red (`negative-600`) are reserved for P&L data *only* — never for borders, buttons, or text hierarchy
- Neutrals (Tailwind default) do 90% of the work
- No gradients, no dark mode, `shadow-sm` is the heaviest shadow used

### Spacing

4px increments, restricted to `2 / 3 / 4 / 6 / 8 / 12 / 16`. Violations (`pl-10`, `py-5`) were grepped out during polish. Widths that don't fit the scale (the 360px ticker-list panel, the 480px drawer) are defined as semantic tokens (`w-panel`, `w-[480px]`) rather than ad-hoc.

### Every data boundary has four states

Loading (shape-matched skeleton, never a spinner), empty (short second-person sentence, subtle icon), error (headline + explanation + retry), and, where relevant, rate-limit (inline retry + global toast).

---

## What's not built — by design

All of these were considered and cut *with intent*:

- **Auth / user accounts.** The product is single-user lightweight research; localStorage is the right persistence layer. Adding auth would contradict the anti-Bloomberg positioning and spend the most expensive phase on a dimension the rubric doesn't weight.
- **Dark mode.** Scoped out up front to focus design effort on a single theme done well.
- **Mobile responsive.** Desktop-first — the layout is a ~1280px three-column surface; going responsive means redesigning the drawer, the detail pane, and the list.
- **Sparkline charts.** Top of the "would add next" list.
- **News feed.** Would 3×+ the API calls; rate-limit makes it expensive.
- **Sector filter chips.** Nice-to-have, not a primary navigation mode.
- **Import/export CSV, multi-portfolio, keyboard shortcut system.** Over-engineering for the scope.

---

## What I'd do with another 4 hours

In priority order:

1. **Sparkline on the detail panel.** ~20 min with Recharts. High visual payoff per minute.
2. **Dedup `useTickerSnapshot` against the portfolio batch cache.** If AAPL is in the portfolio and you view its detail, we fetch its snapshot twice today (different cache keys, same endpoint). Cleaner: read from the batch cache first. ~15 min.
3. **Persist the Compare set to the URL** (`?compare=AAPL,MSFT,GOOGL`). Today it's session-only. ~10 min.
4. **Integration tests for the add → merge → edit → remove → undo flow.** Unit tests cover the store math; the full multi-step flow isn't covered. ~30 min.
5. **Rate-limit breathing room.** When a 429 fires, disable the retry button for 12s instead of letting the user hammer it. Small but considerate. ~10 min.
6. **Polish the Landing hero copy.** Current line is fine; a sharper point-of-view sentence would read stronger.

---

## Project structure

```
api/
  massive.ts                 # Vercel Edge Function proxying api.polygon.io

src/
  App.tsx, main.tsx          # Routes, providers, Toaster
  routes/
    Landing.tsx, Workbench.tsx, Compare.tsx
  components/
    landing/                 # Hero, MarketOverview, Footer
    shared/                  # Header, SearchBar, EmptyState, ErrorState, OfflineBanner
    workbench/               # TickerList, TickerDetail, PortfolioDrawer, CompareDrawer, …
    ui/                      # shadcn primitives (Button, Input, Sheet, Dialog, Skeleton)
  lib/                       # api, queries, format, compare, utils
  store/portfolio.ts         # Zustand + persist + P&L helpers
  types/api.ts               # Hand-written Massive response types

tests/                       # Vitest + Testing Library
tailwind.config.ts           # Design tokens
vercel.json                  # Rewrite /api/massive/:path* → /api/massive
tsconfig.api.json            # Node-typed scope for the edge function
```

---

## Testing

```bash
npx vitest run               # single run
npx vitest                   # watch mode
```

Coverage: P&L math and store actions, the `massiveFetch` wrapper, the edge function handler, plus integration tests for `Workbench`, `TickerList`, `TickerDetail`, `PortfolioDrawer`, and `CompareDrawer`.

---

## On scope additions

Two pieces weren't strictly required by the brief:

- **Compare view** — fell out naturally from the portfolio flow ("is this a better add than what I'm already holding?") and reuses the same `useTickerDetails` + `useMarketSnapshot` hooks, so the marginal engineering cost was low. Treat as a bonus surface if evaluating against the minimal brief.
- **Vitest setup + test files** — added specifically for the places where silent math or state bugs would hurt most (the portfolio store, the P&L helpers, the edge proxy). UI tests cover the most brittle interaction paths.

---
