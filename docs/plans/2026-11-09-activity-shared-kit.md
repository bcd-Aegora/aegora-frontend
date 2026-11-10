# Activity Shared Kit Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Extract shared `RequestRow` + `RecentRequests` so Overview’s recent list and Transactions’ expandable rows render from one implementation, without changing routes or nav.

**Architecture:** Keep ownership under `features/transactions/`. Add a pure sort helper (TDD), then `RequestRow` with `compact` | `expandable` variants, then a thin `RecentRequests` list wrapper. Overview and Transactions become consumers; no new store; Overview keeps raw mock outcomes (no `withApproval`).

**Tech Stack:** Next.js App Router, React 19, TypeScript, Tailwind v4, `node:test` via `npx tsx --test`

**Spec:** `docs/specs/2026-11-09-activity-shared-kit-design.md`

## Global Constraints

- Keep routes `/overview` and `/transactions` and existing sidebar nav.
- Do not merge Approvals / Providers / Agents / Preflight.
- Do not unify `DecisionSplit` with `TransactionsSummary`.
- Do not change `ActivityChart` behavior.
- Overview compact rows use raw `INITIAL_TRANSACTIONS` (no `withApproval`).
- Demo mocks only; no new backend APIs.
- Prefer tracked docs under `docs/specs/` / `docs/plans/` (`docs/superpowers/` is gitignored).

---

## File map

| File | Responsibility |
|------|----------------|
| Create: `src/features/transactions/sortTransactions.ts` | Pure `sortByRequestedAtDesc` |
| Create: `src/features/transactions/sortTransactions.test.ts` | `node:test` coverage for sort |
| Create: `src/features/transactions/RequestRow.tsx` | Compact link row + expandable audit row |
| Create: `src/features/transactions/RecentRequests.tsx` | Limited newest list + empty state |
| Modify: `src/features/transactions/TransactionsPage.tsx` | Use `RequestRow` expandable; delete local `TransactionRow` |
| Modify: `src/features/dashboard/OverviewPage.tsx` | Use `RecentRequests`; drop local recent-list markup / unused decision glyph constants if unused |

---

### Task 1: Sort helper (TDD)

**Files:**
- Create: `src/features/transactions/sortTransactions.ts`
- Create: `src/features/transactions/sortTransactions.test.ts`

**Interfaces:**
- Consumes: `Transaction` from `./types` (`requestedAt: string`)
- Produces: `sortByRequestedAtDesc(transactions: readonly Transaction[]): Transaction[]` — new array, newest `requestedAt` first; does not mutate input; stable for equal timestamps (preserve relative order via index tie-break)

- [ ] **Step 1: Write the failing test**

```ts
import assert from "node:assert/strict";
import test from "node:test";
import { sortByRequestedAtDesc } from "./sortTransactions";
import type { Transaction } from "./types";

function stub(partial: Pick<Transaction, "id" | "requestedAt">): Transaction {
  return {
    id: partial.id,
    correlationId: "cor",
    requestedAt: partial.requestedAt,
    agentName: "A",
    providerName: "P",
    providerVerified: true,
    serviceName: "S",
    amount: "1.00",
    asset: "USDC",
    network: "Base Sepolia",
    decision: "ALLOW",
    reasonCodes: [],
    policyVersion: 1,
    outcome: "SETTLED",
    riskNote: "",
    requestHash: "0xabc",
  };
}

test("sortByRequestedAtDesc returns newest first without mutating input", () => {
  const a = stub({ id: "a", requestedAt: "2026-11-04T09:00:00.000Z" });
  const b = stub({ id: "b", requestedAt: "2026-11-04T11:00:00.000Z" });
  const c = stub({ id: "c", requestedAt: "2026-11-04T10:00:00.000Z" });
  const input = [a, b, c];
  const sorted = sortByRequestedAtDesc(input);
  assert.deepEqual(
    sorted.map((tx) => tx.id),
    ["b", "c", "a"],
  );
  assert.deepEqual(
    input.map((tx) => tx.id),
    ["a", "b", "c"],
  );
});

test("sortByRequestedAtDesc keeps equal timestamps in original relative order", () => {
  const t = "2026-11-04T10:00:00.000Z";
  const first = stub({ id: "first", requestedAt: t });
  const second = stub({ id: "second", requestedAt: t });
  const sorted = sortByRequestedAtDesc([first, second]);
  assert.deepEqual(
    sorted.map((tx) => tx.id),
    ["first", "second"],
  );
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx tsx --test src/features/transactions/sortTransactions.test.ts`  
Expected: FAIL (module / export not found)

- [ ] **Step 3: Write minimal implementation**

```ts
import type { Transaction } from "./types";

/** Newest `requestedAt` first. Returns a new array; equal timestamps keep input order. */
export function sortByRequestedAtDesc(transactions: readonly Transaction[]): Transaction[] {
  return transactions
    .map((tx, index) => ({ tx, index }))
    .sort((a, b) => {
      const byTime = b.tx.requestedAt.localeCompare(a.tx.requestedAt);
      return byTime !== 0 ? byTime : a.index - b.index;
    })
    .map(({ tx }) => tx);
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx tsx --test src/features/transactions/sortTransactions.test.ts`  
Expected: PASS (2 tests)

- [ ] **Step 5: Commit**

```bash
git add src/features/transactions/sortTransactions.ts src/features/transactions/sortTransactions.test.ts
git commit -m "Add sortByRequestedAtDesc helper for shared activity lists."
```

---

### Task 2: `RequestRow` (expandable + compact)

**Files:**
- Create: `src/features/transactions/RequestRow.tsx`
- Modify: `src/features/transactions/TransactionsPage.tsx` (swap to shared row; delete local `TransactionRow`)

**Interfaces:**
- Consumes: `Transaction`, `OUTCOME_*` / `withApproval` already on page, `buildTimeline`, UI primitives (`Card`, `DecisionBadge`, `StatusBadge`, `Facts`, `Timeline`, `Link`), `formatAmount` / `formatUtc` / `shortHash`
- Produces:

```ts
export function RequestRow(props:
  | { tx: Transaction; variant: "compact" }
  | { tx: Transaction; variant: "expandable"; open: boolean; onToggle: () => void }
): React.JSX.Element
```

- [ ] **Step 1: Create `RequestRow.tsx` with both variants**

Move the existing expandable markup from `TransactionsPage`’s `TransactionRow` into `RequestRow` when `variant === "expandable"`. Keep the decision rail (`RAIL`), `aria-expanded` / `aria-controls`, facts panel, timeline, and cross-links exactly as today.

Add `variant === "compact"` as a `<li>` wrapping a `Link` to `/transactions?tx=${tx.id}` with this structure (match Overview’s current recent row reading order):

```tsx
<Link
  href={`/transactions?tx=${tx.id}`}
  className="flex flex-wrap items-center gap-3 px-4 py-3.5 transition-colors duration-150 first:rounded-t-[1.15rem] last:rounded-b-[1.15rem] hover:bg-[#f6f8fd]"
>
  <span
    aria-hidden="true"
    className={`relative z-10 grid h-9 w-9 shrink-0 place-items-center rounded-full text-sm font-bold ring-4 ring-white/90 ${AVATAR[tx.decision]}`}
  >
    {GLYPH[tx.decision]}
  </span>
  <div className="min-w-0 flex-1">
    <p className="text-sm font-semibold break-words">
      {tx.agentName} → {tx.providerName}
    </p>
    <p className="truncate text-xs text-brand-muted">
      {tx.serviceName}, {formatUtc(tx.requestedAt)}
    </p>
  </div>
  <div className="flex items-center gap-2">
    <span className="font-display text-base font-bold tracking-tight tabular-nums">
      {formatAmount(tx.amount, tx.asset)}
    </span>
    <DecisionBadge decision={tx.decision} />
    <span className="hidden 2xl:inline-flex">
      <StatusBadge tone={OUTCOME_TONE[tx.outcome]}>{OUTCOME_LABEL[tx.outcome]}</StatusBadge>
    </span>
  </div>
</Link>
```

Define local constants in `RequestRow.tsx` (moved from Overview):

```ts
const AVATAR: Record<Decision, string> = {
  ALLOW: "bg-ok-soft text-ok-ink",
  REVIEW: "bg-warn-soft text-warn-ink",
  BLOCK: "bg-bad-soft text-bad-ink",
};
const GLYPH: Record<Decision, string> = { ALLOW: "✓", REVIEW: "II", BLOCK: "✕" };
const RAIL: Record<Decision, string> = { ALLOW: "bg-ok", REVIEW: "bg-warn", BLOCK: "bg-bad" };
```

File must start with `"use client";` because expandable uses `useId` and click handlers.

- [ ] **Step 2: Wire TransactionsPage**

In `TransactionsPage.tsx`:

1. Import `RequestRow` from `./RequestRow`.
2. Replace `<TransactionRow … />` with:

```tsx
<RequestRow
  key={tx.id}
  tx={tx}
  variant="expandable"
  open={openId === tx.id}
  onToggle={() => setOpenId(openId === tx.id ? null : tx.id)}
/>
```

3. Delete the local `TransactionRow` function and unused imports that only it needed (`useId`, `Facts`, `Timeline`, `buildTimeline`, `OUTCOME_MONEY`, `shortHash`, `RAIL`) — keep imports still required by the page shell.

- [ ] **Step 3: Typecheck**

Run: `npx tsc --noEmit`  
Expected: exit 0

- [ ] **Step 4: Manual smoke (Transactions)**

Run: `npm run dev` if not already running. Open `/transactions`.  
Expected: filters work; expand/collapse shows timeline; `?tx=txn_0110` opens/scrolls that row.

- [ ] **Step 5: Commit**

```bash
git add src/features/transactions/RequestRow.tsx src/features/transactions/TransactionsPage.tsx
git commit -m "Extract RequestRow for shared compact and expandable request UI."
```

---

### Task 3: `RecentRequests` + Overview wiring

**Files:**
- Create: `src/features/transactions/RecentRequests.tsx`
- Modify: `src/features/dashboard/OverviewPage.tsx`

**Interfaces:**
- Consumes: `sortByRequestedAtDesc`, `RequestRow`, `Transaction`, `EmptyState`, `Card` (optional — Overview already wraps in `Card`)
- Produces:

```ts
export function RecentRequests(props: {
  transactions: readonly Transaction[];
  limit?: number; // default 5
}): React.JSX.Element
```

Behavior: if `transactions.length === 0`, render `<EmptyState title="No requests yet" description="When an agent asks to pay, the request and its decision show up here." />`. Otherwise take `sortByRequestedAtDesc(transactions).slice(0, limit)` and render:

```tsx
<ul className="divide-y divide-brand-indigo/10">
  {items.map((tx) => (
    <RequestRow key={tx.id} tx={tx} variant="compact" />
  ))}
</ul>
```

Do **not** put “All transactions” inside this component — Overview keeps that on `SectionHeading`.

- [ ] **Step 1: Create `RecentRequests.tsx`**

Implement the API above. Mark `"use client"` only if required by `RequestRow` import chain (safe to include).

- [ ] **Step 2: Update OverviewPage**

1. Import `RecentRequests` from `@/features/transactions/RecentRequests`.
2. In the “Recent requests” card, replace the hand-built `INITIAL_TRANSACTIONS.slice(0, 5).map(...)` list with:

```tsx
<Card className="!p-0">
  <RecentRequests transactions={INITIAL_TRANSACTIONS} limit={5} />
</Card>
```

3. Remove unused Overview locals that only served the old list: `AVATAR`, `GLYPH`, and imports only they needed (`DecisionBadge` / `OUTCOME_LABEL` / `OUTCOME_TONE` / `formatAmount` / `formatUtc` if no longer referenced elsewhere in the file). Keep `INITIAL_TRANSACTIONS` for KPIs/chart/spend math.
4. Leave hero, KPI strip, chart, attention, agents, HowItWorks unchanged.

- [ ] **Step 3: Typecheck**

Run: `npx tsc --noEmit`  
Expected: exit 0

- [ ] **Step 4: Manual smoke (Overview → Transactions)**

Open `/overview`.  
Expected: Recent requests shows 5 newest rows with same agent→provider / amount / decision language. Click a row → `/transactions?tx=…` with that row open. Overview still feels like a dashboard (chart + KPIs intact).

- [ ] **Step 5: Re-run sort unit tests**

Run: `npx tsx --test src/features/transactions/sortTransactions.test.ts`  
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add src/features/transactions/RecentRequests.tsx src/features/dashboard/OverviewPage.tsx
git commit -m "Wire Overview recent requests through shared RecentRequests kit."
```

---

## Spec coverage checklist

| Spec requirement | Task |
|------------------|------|
| `RequestRow` compact + expandable | Task 2 |
| `RecentRequests` limit + empty | Task 3 |
| `sortByRequestedAtDesc` | Task 1 |
| Overview uses shared list; other sections unchanged | Task 3 |
| Transactions uses shared expandable row; filters/deep link kept | Task 2 |
| No `withApproval` on Overview | Task 3 (raw `INITIAL_TRANSACTIONS`) |
| Leave DecisionSplit / TransactionsSummary / ActivityChart alone | All tasks |
| Typecheck + manual verification | Tasks 2–3 |

## Self-review notes

- No TBD/placeholder steps.
- Signatures consistent: `sortByRequestedAtDesc` → `RecentRequests` → `RequestRow`.
- Commit steps are PowerShell-safe one-liners (this repo’s shell is PowerShell; avoid bash heredocs when executing).
