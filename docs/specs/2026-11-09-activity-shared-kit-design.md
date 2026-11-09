# Activity shared kit — Overview ↔ Transactions

**Date:** 2026-11-09  
**Repo:** `aegora-frontend`  
**Status:** Draft for implementation planning  

> Note: This repo gitignores `docs/superpowers/`, so the tracked copy lives under `docs/specs/`.

## Problem

Overview and Transactions both present payment requests (agent → provider, amount, decision, outcome) with parallel markup and styling. The dashboard “Recent requests” list and the transactions table drift apart whenever one page is polished alone.

## Goal

Keep routes `/overview` and `/transactions`. Make Overview’s activity list use the **same presentational components** as Transactions so a request reads the same in both places. Overview remains a dashboard (short list + existing hero/KPIs/chart). Transactions remains the full filtered list with expandable audit detail.

## Non-goals

- Removing or merging sidebar destinations / routes
- Merging Approvals, Providers, Agents, or Preflight in this pass
- New backend APIs (continue demo mocks)
- Unifying `DecisionSplit` (count-based) with `TransactionsSummary` (amount-based)
- Changing `ActivityChart` behavior
- Applying Approvals `withApproval` overlay on Overview compact rows (preserve current Overview outcome display)

## Approach

**Shared presentational kit**, owned by `features/transactions/`. Overview imports the kit. A later pass may graduate the kit into `features/activity/` if Approvals needs the same primitives.

## Components

### `RequestRow`

Owned by `features/transactions/`.

| Prop | Notes |
|------|--------|
| `tx` | `Transaction` |
| `variant` | `"compact"` \| `"expandable"` |
| `open` / `onToggle` | Required for `expandable` only |

- **compact (Overview):** Link to `/transactions?tx={id}`. Shows agent → provider, service/time, amount, `DecisionBadge`, and outcome badge when space allows. Reuses the same decision/amount reading order as expandable.
- **expandable (Transactions):** Current `TransactionRow` behavior — decision rail, toggle button, `aria-expanded` / `aria-controls`, facts + audit timeline when open.

### `RecentRequests`

Thin list wrapper:

- Inputs: ordered `transactions`, `limit` (Overview uses `5`)
- Renders `RequestRow` with `variant="compact"`
- Shared empty state when the list is empty
- Does not own the “All transactions” heading action (Overview keeps that on `SectionHeading`)

### Unchanged ownership

- `DecisionSplit` — stays under dashboard / hero (count-based)
- `TransactionsSummary` — stays Transactions-only (amount-based bar + moved/held/stopped)
- `ActivityChart`, attention list, agent roster, HowItWorks — Overview-only

## Data flow

- Both pages continue to read `INITIAL_TRANSACTIONS` from `features/transactions/mockTransactions`.
- No new client store for this pass.
- Transactions continues to map rows through `withApproval(...)` before filter/render.
- Overview compact rows continue to use raw mock transactions (document intentional divergence).
- Extract a small pure helper (e.g. `sortByRequestedAtDesc`) for newest-first ordering so Overview and any future compact consumers share one sort.

## Page changes

### Overview

- Replace hand-built recent-request `<li><Link>…` markup with `<RecentRequests limit={5} />`.
- Leave hero, KPI strip, chart, needs-attention, agents, HowItWorks as-is.

### Transactions

- Replace inline `TransactionRow` with `<RequestRow variant="expandable" … />`.
- Keep `PageHeader`, `TransactionsSummary`, `FilterChips`, deep link `?tx=` scroll/open behavior.

## Empty and edge cases

- Truly empty mock list: shared empty copy via `RecentRequests` / existing Transactions empty state.
- Filter yields zero on Transactions: keep existing filter-empty `EmptyState` (not the shared recent wrapper).
- Compact deep link to unknown id: Transactions keeps today’s fallback (open first row / ignore missing id).
- Mixed assets: `TransactionsSummary` still returns null if assets differ; Overview demo-day USDC KPIs unchanged.

## Testing / verification

1. `npx tsc --noEmit`
2. Manual: Overview recent row → `/transactions?tx=…` with that row open/scrolled
3. Manual: Transactions expand/collapse + decision filters
4. Visual: compact and expandable share decision badge, amount, and agent→provider order
5. Optional: unit test for `sortByRequestedAtDesc` if extracted as a pure helper

## Follow-ups (not this pass)

- Graduate kit to `features/activity/` when Approvals reuses request rows
- Optionally feed Overview compact rows through `withApproval` for live outcome parity
- Provider / Govern section merges (separate brainstorms)

## Success criteria

- One `RequestRow` implementation serves both pages
- Overview still feels like a dashboard, not a second transactions page
- No route or nav IA change
- Deep links and expandable audit timeline still work on Transactions
