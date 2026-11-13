# Payments Drawer and Audit on Real Data Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Open any payment in a side drawer showing decision, reasons, policy version, approval, settlement and receipt on the shared timeline, and rebuild Audit as Incidents, Policy changes and Receipt evidence from real API data.

**Architecture:** Pure mappers hold the logic and are unit-tested (`paymentDrawerModel.ts`, `policyChanges.ts`, `auditIncidents.ts`, existing `mapAuditTimeline.tsx` and `riskFromLedger.ts`). `PaymentDrawer` owns the per-payment fetch and is mounted per record through the existing `Drawer` primitive. `TransactionsPage` keeps only the list and the selected id. `TrustPage` loads once and derives its sections with `useMemo`.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript, Tailwind v4 tokens, node:test via `tsx` (`npm test`), the typed `ApiClient`.

**Spec:** `docs/specs/2026-11-13-payments-drawer-and-audit-design.md` (read it and `AGENTS.md` first; the Next.js in this repo has breaking changes, check `node_modules/next/dist/docs/` before touching routing or metadata).

## Global Constraints

- **No `Co-Authored-By` trailers** on commits and no Claude footers anywhere. Commit messages end at the body.
- **Never touch, stage, stash or revert files outside this plan.** 23 uncommitted files exist in the working tree. Only the files listed in Task 1 belong to this slice. Never use `git add -A`, `git add .`, `git stash` or `git checkout -- <file>` on a file you did not create.
- **Never `git worktree remove --force` or delete a directory junction** (it deletes `node_modules` contents).
- API calls go through the typed `ApiClient` only. UI permission checks are UX only; the backend is authoritative. Do not recreate backend financial rules in the browser.
- Every data-driven view handles loading, empty, success, validation failure, permission denied, dependency failure.
- Financial views always show amount, asset/network, provider and the approval/policy consequence.
- State is never colour-only (glyph plus word). Drawer is the existing `components/ui/Drawer` and is mounted with `key={id}`.
- Checks that must be green after every task: `npm run typecheck`, `npm run lint`, `npm test`. After `npm run build` or `typecheck`, restore tool-rewritten files with `git checkout -- tsconfig.tsbuildinfo next-env.d.ts` (these two only).
- Test command for one file: `npx tsx --test <path>`.

## File Structure

| File | Responsibility |
|---|---|
| `src/features/transactions/paymentDrawerModel.ts` (new) | Pure: `PaymentEvidence`, `approvalSummary`, `drawerFacts` |
| `src/features/transactions/paymentDrawerModel.test.ts` (new) | Tests for the above |
| `src/features/transactions/PaymentDrawer.tsx` (new) | Drawer UI, fetch of timeline, receipt, approval |
| `src/features/transactions/RequestRow.tsx` (modify) | Expandable variant becomes a plain "openable" row |
| `src/features/transactions/TransactionsPage.tsx` (modify) | List plus selected id; mounts the drawer; drops inline audit fetching |
| `src/features/trust/policyChanges.ts` (new) + `.test.ts` | Pure: policies per agent to display rows |
| `src/features/trust/auditIncidents.ts` (new) + `.test.ts` | Pure: active incident rows, scope label |
| `src/features/trust/AuditIncidents.tsx` (new) | Incidents section |
| `src/features/trust/PolicyChanges.tsx` (new) | Policy changes section |
| `src/features/trust/TrustPage.tsx` (modify) | Three sections; one load; derived risk events |
| `src/app/(dashboard)/trust/page.tsx` (modify) | Restore the page metadata title |

---

### Task 1: Baseline the existing in-scope work

This task needs the user's explicit "yes" before any `git commit`. Ask once with the file list below, then proceed.

**Files (in scope, currently uncommitted):**
- `src/features/transactions/mapAuditTimeline.tsx`, `TransactionsPage.tsx`, `RequestRow.tsx`, `types.ts`, `mapTransactions.ts`, `mapTransactions.test.ts`
- `src/features/trust/riskFromLedger.ts`, `riskFromLedger.test.ts`, `TrustPage.tsx`
- `src/app/(dashboard)/trust/page.tsx`

**Not in scope (leave exactly as they are):** every other modified or untracked file, including `ApprovalsSync.tsx`, `RegisterCatalogPanel.tsx`, `ProviderPage`, `ServicesPage`, `OverviewPage`, `ConsoleShell`, Agents files, `TransactionsSummary`-adjacent edits not listed above.

**Interfaces:**
- Produces: a clean baseline where the in-scope files are committed. Later tasks assume `Transaction` has `agentId?`, `paymentRequestId?`, `providerId?` and that `mapApiTransactions` accepts `providers`.

- [ ] **Step 1: Confirm the in-scope files do not import out-of-scope uncommitted files**

Run:
```bash
git status --short
grep -n "ApprovalsSync\|RegisterCatalogPanel\|agentActivity\|AgentSpend" src/features/transactions/*.ts src/features/transactions/*.tsx src/features/trust/*.ts src/features/trust/*.tsx "src/app/(dashboard)/trust/page.tsx"
```
Expected: the grep prints nothing. If it prints a match, stop and report which file imports which; do not commit.

- [ ] **Step 2: Restore the lost page title**

`src/app/(dashboard)/trust/page.tsx` lost `export const metadata: Metadata = { title: "Audit — Aegora" };`. Put it back above the default export, keeping the session lookup:
```tsx
import type { Metadata } from "next";
import { TrustPage } from "@/features/trust/TrustPage";
import { getSession } from "@/lib/auth/get-session";

export const metadata: Metadata = { title: "Audit — Aegora" };

export default async function Page() {
  const session = await getSession();
  return <TrustPage workspaceId={session?.workspaceId ?? "ws_demo"} />;
}
```
Keep whatever import lines the file already has if they differ; only the `Metadata` import and the `metadata` export are being restored.

- [ ] **Step 3: Run the checks**

Run: `npm run typecheck && npm run lint && npm test`
Expected: all pass. Restore `tsconfig.tsbuildinfo` and `next-env.d.ts` afterwards with `git checkout -- tsconfig.tsbuildinfo next-env.d.ts`.

- [ ] **Step 4: Ask the user to confirm the commit**

Say: "I will commit these 10 files as two commits (payments timeline wiring, audit risk feed) and leave the other 13 untouched. OK?" Wait for a yes.

- [ ] **Step 5: Commit in two reviewable commits**

```bash
git add src/features/transactions/mapAuditTimeline.tsx src/features/transactions/TransactionsPage.tsx src/features/transactions/RequestRow.tsx src/features/transactions/types.ts src/features/transactions/mapTransactions.ts src/features/transactions/mapTransactions.test.ts
git commit -m "feat(payments): load the live audit timeline and receipt for an opened payment"
git add src/features/trust/riskFromLedger.ts src/features/trust/riskFromLedger.test.ts src/features/trust/TrustPage.tsx "src/app/(dashboard)/trust/page.tsx"
git commit -m "feat(audit): build the risk feed from the ledger and active incidents"
git status --short
```
Expected: `git status --short` lists only the 13 out-of-scope files.

---

### Task 2: Policy changes mapper

**Files:**
- Create: `src/features/trust/policyChanges.ts`
- Test: `src/features/trust/policyChanges.test.ts`

**Interfaces:**
- Produces:
```ts
export type PolicyChangeRow = {
  id: string;
  agentId: string;
  agentName: string;
  version: number;
  status: "ACTIVE" | "SUPERSEDED";
  publishedBy: string;
  publishedAt: string; // ISO
  policyHash: string;
};
export type PolicyFetchResult =
  | { agentId: string; policies: readonly ApiPolicy[] }
  | { agentId: string; failed: true };
export type PolicyChanges = { rows: PolicyChangeRow[]; failedAgentNames: string[] };
export function mapPolicyChanges(input: {
  agents: readonly { id: string; name: string }[];
  results: readonly PolicyFetchResult[];
}): PolicyChanges;
```

- [ ] **Step 1: Write the failing test**

```ts
import assert from "node:assert/strict";
import { test } from "node:test";
import type { ApiPolicy } from "@/lib/api/types";
import { mapPolicyChanges } from "./policyChanges";

const policy = (over: Partial<ApiPolicy>): ApiPolicy => ({
  id: "pol_1",
  agentId: "agt_1",
  workspaceId: "ws_demo",
  version: 1,
  status: "ACTIVE",
  rules: {} as unknown as ApiPolicy["rules"],
  policyHash: "a".repeat(64),
  supersedesPolicyId: null,
  activeFrom: null,
  expiresAt: null,
  createdBySubject: "user_owner",
  createdAt: "2026-11-10T10:00:00.000Z",
  ...over,
});

const agents = [
  { id: "agt_1", name: "ResearchBot" },
  { id: "agt_2", name: "BuyerBot" },
];

test("rows are newest first and carry the agent name, publisher and hash", () => {
  const out = mapPolicyChanges({
    agents,
    results: [
      { agentId: "agt_1", policies: [policy({ id: "p1", version: 1, status: "SUPERSEDED" }), policy({ id: "p2", version: 2, createdAt: "2026-11-12T09:00:00.000Z" })] },
      { agentId: "agt_2", policies: [policy({ id: "p3", agentId: "agt_2", createdAt: "2026-11-11T09:00:00.000Z" })] },
    ],
  });
  assert.deepEqual(out.rows.map((r) => r.id), ["p2", "p3", "p1"]);
  assert.equal(out.rows[0].agentName, "ResearchBot");
  assert.equal(out.rows[0].publishedBy, "user_owner");
  assert.equal(out.rows[0].policyHash, "a".repeat(64));
  assert.deepEqual(out.failedAgentNames, []);
});

test("an agent whose policies failed to load is reported, not dropped silently", () => {
  const out = mapPolicyChanges({
    agents,
    results: [
      { agentId: "agt_1", policies: [policy({})] },
      { agentId: "agt_2", failed: true },
    ],
  });
  assert.equal(out.rows.length, 1);
  assert.deepEqual(out.failedAgentNames, ["BuyerBot"]);
});

test("no agents gives no rows and no failures", () => {
  assert.deepEqual(mapPolicyChanges({ agents: [], results: [] }), { rows: [], failedAgentNames: [] });
});
```

- [ ] **Step 2: Run it and see it fail**

Run: `npx tsx --test src/features/trust/policyChanges.test.ts`
Expected: FAIL, cannot find module `./policyChanges`.

- [ ] **Step 3: Implement**

```ts
import type { ApiPolicy } from "@/lib/api/types";

export type PolicyChangeRow = {
  id: string;
  agentId: string;
  agentName: string;
  version: number;
  status: "ACTIVE" | "SUPERSEDED";
  publishedBy: string;
  publishedAt: string;
  policyHash: string;
};

export type PolicyFetchResult =
  | { agentId: string; policies: readonly ApiPolicy[] }
  | { agentId: string; failed: true };

export type PolicyChanges = { rows: PolicyChangeRow[]; failedAgentNames: string[] };

/**
 * Summarises policy versions across agents for the Audit page. The API lists policies per agent,
 * so this is a client-side aggregate. A summary only: the backend decides which policy applies.
 */
export function mapPolicyChanges(input: {
  agents: readonly { id: string; name: string }[];
  results: readonly PolicyFetchResult[];
}): PolicyChanges {
  const names = new Map(input.agents.map((a) => [a.id, a.name]));
  const rows: PolicyChangeRow[] = [];
  const failedAgentNames: string[] = [];

  for (const result of input.results) {
    const agentName = names.get(result.agentId) ?? result.agentId;
    if ("failed" in result) {
      failedAgentNames.push(agentName);
      continue;
    }
    for (const p of result.policies) {
      rows.push({
        id: p.id,
        agentId: p.agentId,
        agentName,
        version: p.version,
        status: p.status,
        publishedBy: p.createdBySubject,
        publishedAt: p.createdAt,
        policyHash: p.policyHash,
      });
    }
  }

  rows.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  return { rows, failedAgentNames };
}
```

- [ ] **Step 4: Run it and see it pass**

Run: `npx tsx --test src/features/trust/policyChanges.test.ts`
Expected: 3 pass.

- [ ] **Step 5: Commit**

```bash
git add src/features/trust/policyChanges.ts src/features/trust/policyChanges.test.ts
git commit -m "feat(audit): summarise policy versions across agents"
```

---

### Task 3: Incident rows for Audit

**Files:**
- Create: `src/features/trust/auditIncidents.ts`
- Test: `src/features/trust/auditIncidents.test.ts`

**Interfaces:**
- Consumes: `Incident` from `@/features/incidents/types` (fields `id, agentId, status, summary, openedBy, openedAt`).
- Produces:
```ts
export type AuditIncidentRow = { id: string; scope: string; summary: string; openedBy: string; openedAt: string };
export function activeIncidentRows(
  incidents: readonly Incident[],
  agentNames: ReadonlyMap<string, string>,
): AuditIncidentRow[]; // ACTIVE only, newest first; scope "All payments" for workspace-wide, else the agent name (or id if unknown)
```

- [ ] **Step 1: Write the failing test**

```ts
import assert from "node:assert/strict";
import { test } from "node:test";
import type { Incident } from "@/features/incidents/types";
import { activeIncidentRows } from "./auditIncidents";

const inc = (over: Partial<Incident> & Pick<Incident, "id">): Incident => ({
  agentId: null,
  status: "ACTIVE",
  summary: "Suspected key leak",
  openedBy: "user_owner",
  openedAt: "2026-11-13T10:00:00.000Z",
  clearedBy: null,
  clearedAt: null,
  ...over,
});

test("keeps only active incidents, newest first", () => {
  const rows = activeIncidentRows(
    [
      inc({ id: "old", openedAt: "2026-11-12T10:00:00.000Z" }),
      inc({ id: "cleared", status: "CLEARED" }),
      inc({ id: "new", openedAt: "2026-11-13T12:00:00.000Z" }),
    ],
    new Map(),
  );
  assert.deepEqual(rows.map((r) => r.id), ["new", "old"]);
});

test("labels workspace-wide and agent scopes", () => {
  const rows = activeIncidentRows(
    [inc({ id: "a" }), inc({ id: "b", agentId: "agt_1" }), inc({ id: "c", agentId: "agt_x" })],
    new Map([["agt_1", "ResearchBot"]]),
  );
  const byId = Object.fromEntries(rows.map((r) => [r.id, r.scope]));
  assert.equal(byId.a, "All payments");
  assert.equal(byId.b, "ResearchBot");
  assert.equal(byId.c, "agt_x");
});
```

- [ ] **Step 2: Run it and see it fail**

Run: `npx tsx --test src/features/trust/auditIncidents.test.ts`
Expected: FAIL, cannot find module.

- [ ] **Step 3: Implement**

```ts
import type { Incident } from "@/features/incidents/types";

export type AuditIncidentRow = {
  id: string;
  scope: string;
  summary: string;
  openedBy: string;
  openedAt: string;
};

/** Active incidents for the Audit page. The API lists only active ones, so cleared history is not available here. */
export function activeIncidentRows(
  incidents: readonly Incident[],
  agentNames: ReadonlyMap<string, string>,
): AuditIncidentRow[] {
  return incidents
    .filter((i) => i.status === "ACTIVE")
    .map((i) => ({
      id: i.id,
      scope: i.agentId === null ? "All payments" : (agentNames.get(i.agentId) ?? i.agentId),
      summary: i.summary,
      openedBy: i.openedBy,
      openedAt: i.openedAt,
    }))
    .sort((a, b) => b.openedAt.localeCompare(a.openedAt));
}
```

- [ ] **Step 4: Run it and see it pass**

Run: `npx tsx --test src/features/trust/auditIncidents.test.ts`
Expected: 2 pass.

- [ ] **Step 5: Commit**

```bash
git add src/features/trust/auditIncidents.ts src/features/trust/auditIncidents.test.ts
git commit -m "feat(audit): list active incidents with their scope for the audit page"
```

---

### Task 4: Audit page, three sections

**Files:**
- Create: `src/features/trust/AuditIncidents.tsx`, `src/features/trust/PolicyChanges.tsx`
- Modify: `src/features/trust/TrustPage.tsx`

**Interfaces:**
- Consumes: `activeIncidentRows`, `AuditIncidentRow` (Task 3); `mapPolicyChanges`, `PolicyChanges`, `PolicyFetchResult` (Task 2); `useIncidentsSnapshot()` returning `{ incidents, load }` where `load.status` is `"idle" | "loading" | "ready" | "failed"` (existing, `features/incidents/incidentsStore`); `riskEventsFromLedger` (existing).
- Produces: `<AuditIncidents rows loadStatus />`, `<PolicyChangesSection changes loading demo />`.

- [ ] **Step 1: Create `AuditIncidents.tsx`**

```tsx
import { EmptyState, Notice, SectionHeading, StatusBadge } from "@/components/ui";
import type { AuditIncidentRow } from "./auditIncidents";
import { formatUtc } from "@/lib/format";

export function AuditIncidents({
  rows,
  loadStatus,
}: {
  rows: readonly AuditIncidentRow[];
  loadStatus: "idle" | "loading" | "ready" | "failed";
}) {
  return (
    <section aria-labelledby="audit-incidents" className="space-y-4">
      <SectionHeading
        id="audit-incidents"
        title="Incidents"
        description="Emergency stops and agent freezes that are in effect now, with who opened them and why."
      />
      {loadStatus === "failed" ? (
        <Notice tone="warning">Could not check for active incidents. Try again from the header bar.</Notice>
      ) : null}
      {loadStatus === "loading" || loadStatus === "idle" ? (
        <EmptyState title="Checking incidents…" description="Loading the current state." />
      ) : rows.length === 0 && loadStatus === "ready" ? (
        <EmptyState title="No active incidents" description="Payments are not stopped and no agent is frozen." />
      ) : (
        <ul className="space-y-3">
          {rows.map((row) => (
            <li key={row.id} className="rounded-xl bg-bad-soft px-4 py-3 text-sm text-bad-ink">
              <p className="flex flex-wrap items-center gap-2 font-semibold">
                <StatusBadge tone="danger">Active</StatusBadge>
                {row.scope}
              </p>
              <p className="mt-1 leading-relaxed">{row.summary}</p>
              <p className="mt-1 text-xs">
                Opened {formatUtc(row.openedAt)} by {row.openedBy}
              </p>
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-brand-muted">
        Cleared incidents are not listed: the API returns only active ones.
      </p>
    </section>
  );
}
```
Before writing, open `src/components/ui/Card.tsx` and `EmptyState.tsx` and match the real prop names of `SectionHeading` (it may not accept `id` or `description`; adapt to what it accepts and keep the `aria-labelledby` pointing at the heading text).

- [ ] **Step 2: Create `PolicyChanges.tsx`**

```tsx
import { EmptyState, Notice, SectionHeading, StatusBadge } from "@/components/ui";
import { formatUtc, shortHash } from "@/lib/format";
import type { PolicyChanges } from "./policyChanges";

export function PolicyChangesSection({
  changes,
  loading,
  demo,
}: {
  changes: PolicyChanges;
  loading: boolean;
  demo: boolean;
}) {
  return (
    <section aria-labelledby="audit-policies" className="space-y-4">
      <SectionHeading
        id="audit-policies"
        title="Policy changes"
        description="Each published policy version: who published it, when, and its hash."
      />
      {changes.failedAgentNames.length > 0 ? (
        <Notice tone="warning">
          Policy history could not be loaded for {changes.failedAgentNames.join(", ")}.
        </Notice>
      ) : null}
      {demo ? (
        <EmptyState title="Policy history needs the live API" description="Demo mode has no recorded policy versions." />
      ) : loading ? (
        <EmptyState title="Loading policy history…" description="Fetching policies for each agent." />
      ) : changes.rows.length === 0 && changes.failedAgentNames.length === 0 ? (
        <EmptyState title="No policy versions yet" description="Publish a policy for an agent to see it here." />
      ) : (
        <ul className="divide-y divide-ink/5 rounded-xl border border-ink/10 bg-white">
          {changes.rows.map((row) => (
            <li key={row.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 text-sm">
              <span className="font-semibold">
                {row.agentName} · v{row.version}
              </span>
              <StatusBadge tone={row.status === "ACTIVE" ? "success" : "neutral"}>
                {row.status === "ACTIVE" ? "Active" : "Superseded"}
              </StatusBadge>
              <span className="text-brand-muted">
                {formatUtc(row.publishedAt)} by {row.publishedBy}
              </span>
              <code className="font-mono text-xs text-brand-indigo">{shortHash(row.policyHash)}</code>
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-brand-muted">A summary of what was published. The backend decides which policy applies.</p>
    </section>
  );
}
```

- [ ] **Step 3: Change the load in `TrustPage.tsx`**

Read the whole file first. Make these changes:

1. Replace the `riskEvents` state with state for the raw inputs and derive the feed:
```tsx
const [transactions, setTransactions] = useState<Transaction[]>([]);
const [agents, setAgents] = useState<{ id: string; name: string }[]>([]);
const [policyResults, setPolicyResults] = useState<PolicyFetchResult[]>([]);
const [policiesLoading, setPoliciesLoading] = useState(live);
```
2. Delete `incidents` from the effect dependency array (it currently refetches the whole ledger every time the incident store changes). The effect deps become `[api, live, reloadKey]`.
3. Inside the effect, after the existing `Promise.all`, set `setTransactions(mapped)`, `setAgents(agents.map(a => ({ id: a.id, name: a.name })))`, keep `setAnchors(...)`. Then load policies without failing the page when one agent fails:
```tsx
const settled = await Promise.allSettled(agents.map((a) => api.listPolicies(a.id)));
if (!cancelled) {
  setPolicyResults(
    settled.map((r, i) =>
      r.status === "fulfilled"
        ? { agentId: agents[i].id, policies: r.value }
        : { agentId: agents[i].id, failed: true as const },
    ),
  );
  setPoliciesLoading(false);
}
```
   (Set `setPoliciesLoading(true)` at the start of the effect and also set it `false` in `finally` when not cancelled, so a failed ledger load does not leave it spinning.)
4. Derive, outside the effect:
```tsx
const { incidents, load: incidentLoad } = useIncidentsSnapshot();
const agentNames = useMemo(() => new Map(agents.map((a) => [a.id, a.name])), [agents]);
const incidentRows = useMemo(() => activeIncidentRows(incidents, agentNames), [incidents, agentNames]);
const riskEvents = useMemo(
  () => (live ? riskEventsFromLedger({ transactions, incidents: [], agentNames }) : [...RISK_EVENTS]),
  [live, transactions, agentNames],
);
const policyChanges = useMemo(
  () => mapPolicyChanges({ agents, results: policyResults }),
  [agents, policyResults],
);
```
   `incidents: []` is deliberate: incidents now have their own section, so the risk feed lists only blocked and review decisions and nothing appears twice.
5. Remove the old `riskEvents` state and its `setRiskEvents` calls.

- [ ] **Step 4: Render the three sections in order**

In the JSX, order the sections: `<AuditIncidents rows={incidentRows} loadStatus={incidentLoad.status} />`, then the existing "Risk events" block (rename its `SectionHeading` title to "Blocked and held payments" so it reads as evidence under Incidents), then `<PolicyChangesSection changes={policyChanges} loading={policiesLoading} demo={!live} />`, then the existing "On-chain evidence" block retitled "Receipt evidence". Keep `RiskPulse`, the load-failure notice and Retry. Update the `PageHeader` `next` text to: `Start with Incidents, then check Blocked and held payments. Each links to the request behind it.`

- [ ] **Step 5: Run the checks**

Run: `npm run typecheck && npm run lint && npm test`
Expected: all green. If `SectionHeading` rejected `id` or `description`, fix the components in Step 1 and 2 to match its real props.

- [ ] **Step 6: Commit**

```bash
git add src/features/trust/AuditIncidents.tsx src/features/trust/PolicyChanges.tsx src/features/trust/TrustPage.tsx
git commit -m "feat(audit): show incidents, policy changes and receipt evidence as three sections"
```

---

### Task 5: Payment drawer model

**Files:**
- Create: `src/features/transactions/paymentDrawerModel.ts`
- Test: `src/features/transactions/paymentDrawerModel.test.ts`

**Interfaces:**
- Consumes: `Transaction` (`features/transactions/types`), `ApiReceipt`, `ApiApproval` (`lib/api/types`), `formatAmount`, `formatUtc`, `shortHash` (`lib/format`).
- Produces:
```ts
export type PaymentEvidence = { receipt: ApiReceipt | null; approval: ApiApproval | null };
export type DrawerFact = { label: string; value: string };
export function approvalSummary(approval: ApiApproval): string;
export function drawerFacts(tx: Transaction, evidence: PaymentEvidence): DrawerFact[];
```
Labels used (tests rely on them): `Amount`, `Network`, `Provider`, `Service`, `Policy`, `Approval`, `Receipt hash`, `Anchor`, `Transaction hash`, `Payment request`, `Correlation ID`.

- [ ] **Step 1: Write the failing test**

```ts
import assert from "node:assert/strict";
import { test } from "node:test";
import type { ApiApproval, ApiReceipt } from "@/lib/api/types";
import { approvalSummary, drawerFacts } from "./paymentDrawerModel";
import type { Transaction } from "./types";

const tx = (over: Partial<Transaction> = {}): Transaction => ({
  id: "txn_1",
  correlationId: "cor_1",
  requestedAt: "2026-11-13T10:00:00.000Z",
  agentName: "ResearchBot",
  paymentRequestId: "prq_1234567890abcdef",
  providerName: "Weather",
  providerVerified: true,
  serviceName: "Forecast",
  amount: "5.00",
  asset: "USDC",
  network: "Base Sepolia",
  decision: "ALLOW",
  reasonCodes: [],
  policyVersion: 3,
  outcome: "SETTLED",
  riskNote: "",
  requestHash: "prq",
  ...over,
});

const approval = (over: Partial<ApiApproval> = {}) =>
  ({
    status: "APPROVED",
    decidedBySubject: "user_reviewer",
    decidedAt: "2026-11-13T10:05:00.000Z",
    decisionNote: "ok to pay",
    expiresAt: "2026-11-14T10:00:00.000Z",
    ...over,
  }) as unknown as ApiApproval;

const receipt = (over: Partial<ApiReceipt> = {}) =>
  ({
    receiptHash: "r".repeat(64),
    policyVersion: 3,
    anchorStatus: "ANCHORED",
    anchorReference: "0x" + "b".repeat(64),
    ...over,
  }) as unknown as ApiReceipt;

const labels = (facts: { label: string }[]) => facts.map((f) => f.label);
const get = (facts: { label: string; value: string }[], label: string) =>
  facts.find((f) => f.label === label)?.value;

test("approvalSummary names who decided, when, and the note", () => {
  const text = approvalSummary(approval());
  assert.match(text, /Approved by user_reviewer/);
  assert.match(text, /Note: ok to pay/);
});

test("approvalSummary covers rejected, pending and expired", () => {
  assert.match(approvalSummary(approval({ status: "REJECTED", decisionNote: null })), /Rejected by user_reviewer/);
  assert.equal(approvalSummary(approval({ status: "PENDING" })), "Waiting for a reviewer");
  assert.match(approvalSummary(approval({ status: "EXPIRED" })), /^Expired /);
});

test("a blocked payment with no receipt or approval shows no receipt or approval rows", () => {
  const facts = drawerFacts(tx({ decision: "BLOCK", outcome: "REFUSED" }), { receipt: null, approval: null });
  assert.ok(!labels(facts).includes("Receipt hash"));
  assert.ok(!labels(facts).includes("Anchor"));
  assert.ok(!labels(facts).includes("Approval"));
  assert.equal(get(facts, "Policy"), "v3");
});

test("receipt evidence shows the hash and the anchor, and prefers the receipt's policy version", () => {
  const facts = drawerFacts(tx(), { receipt: receipt({ policyVersion: 4 }), approval: null });
  assert.equal(get(facts, "Policy"), "v4");
  assert.ok(get(facts, "Receipt hash")?.includes("rrrrrrrr"));
  assert.ok(get(facts, "Anchor")?.includes("0xbbbbbb"));
});

test("an unanchored receipt says so", () => {
  const facts = drawerFacts(tx(), { receipt: receipt({ anchorStatus: "UNANCHORED", anchorReference: null }), approval: null });
  assert.equal(get(facts, "Anchor"), "Not anchored yet");
});

test("approval row uses the loaded approval, else a waiting label", () => {
  const withApproval = drawerFacts(tx({ decision: "REVIEW", approvalId: "apr_1" }), { receipt: null, approval: approval() });
  assert.match(get(withApproval, "Approval") ?? "", /Approved by user_reviewer/);
  const waiting = drawerFacts(tx({ decision: "REVIEW", approvalId: "apr_1", outcome: "AWAITING_APPROVAL" }), { receipt: null, approval: null });
  assert.equal(get(waiting, "Approval"), "Waiting for a reviewer");
});
```

- [ ] **Step 2: Run it and see it fail**

Run: `npx tsx --test src/features/transactions/paymentDrawerModel.test.ts`
Expected: FAIL, cannot find module.

- [ ] **Step 3: Implement**

```ts
import type { ApiApproval, ApiReceipt } from "@/lib/api/types";
import { formatAmount, formatUtc, shortHash } from "@/lib/format";
import type { Transaction } from "./types";

export type PaymentEvidence = { receipt: ApiReceipt | null; approval: ApiApproval | null };
export type DrawerFact = { label: string; value: string };

export function approvalSummary(approval: ApiApproval): string {
  if (approval.status === "PENDING") return "Waiting for a reviewer";
  if (approval.status === "EXPIRED") return `Expired ${formatUtc(approval.expiresAt)}`;
  const verb = approval.status === "APPROVED" ? "Approved" : "Rejected";
  const who = approval.decidedBySubject ?? "a reviewer";
  const when = approval.decidedAt ? ` ${formatUtc(approval.decidedAt)}` : "";
  const note = approval.decisionNote ? `. Note: ${approval.decisionNote}` : "";
  return `${verb} by ${who}${when}${note}`;
}

/** The money and evidence facts shown in the payment drawer. Rows with no data are omitted, not blanked. */
export function drawerFacts(tx: Transaction, evidence: PaymentEvidence): DrawerFact[] {
  const { receipt, approval } = evidence;
  const facts: DrawerFact[] = [
    { label: "Amount", value: formatAmount(tx.amount, tx.asset) },
    { label: "Network", value: tx.network },
    { label: "Provider", value: `${tx.providerName}${tx.providerVerified ? "" : " (unverified)"}` },
    { label: "Service", value: tx.serviceName },
    { label: "Policy", value: `v${receipt?.policyVersion ?? tx.policyVersion}` },
  ];

  if (approval) {
    facts.push({ label: "Approval", value: approvalSummary(approval) });
  } else if (tx.approvalId) {
    facts.push({
      label: "Approval",
      value: tx.outcome === "AWAITING_APPROVAL" ? "Waiting for a reviewer" : tx.approvalId,
    });
  }

  const receiptHash = receipt?.receiptHash ?? tx.receiptHash;
  if (receiptHash) facts.push({ label: "Receipt hash", value: shortHash(receiptHash) });

  if (receipt) {
    facts.push({
      label: "Anchor",
      value:
        receipt.anchorStatus === "ANCHORED" && receipt.anchorReference
          ? shortHash(receipt.anchorReference)
          : "Not anchored yet",
    });
  } else if (tx.anchorTx) {
    facts.push({ label: "Anchor", value: shortHash(tx.anchorTx) });
  }

  if (tx.txHash) facts.push({ label: "Transaction hash", value: shortHash(tx.txHash) });
  facts.push({ label: "Payment request", value: shortHash(tx.paymentRequestId ?? tx.requestHash) });
  facts.push({ label: "Correlation ID", value: tx.correlationId });
  return facts;
}
```

- [ ] **Step 4: Run it and see it pass**

Run: `npx tsx --test src/features/transactions/paymentDrawerModel.test.ts`
Expected: 6 pass. If `shortHash` output makes the `includes("rrrrrrrr")` or `includes("0xbbbbbb")` assertions fail, read `src/lib/format.ts` and adjust the expected substring to the real head/tail format; do not change `shortHash`.

- [ ] **Step 5: Commit**

```bash
git add src/features/transactions/paymentDrawerModel.ts src/features/transactions/paymentDrawerModel.test.ts
git commit -m "feat(payments): model the facts shown in the payment drawer"
```

---

### Task 6: PaymentDrawer component

**Files:**
- Create: `src/features/transactions/PaymentDrawer.tsx`

**Interfaces:**
- Consumes: `Drawer` (props `label`, `onRequestClose`, `onClosed`, `width`), `Timeline`, `TimelineStep`, `Facts`, `DecisionBadge`, `StatusBadge`, `Notice`, `Button` from `@/components/ui`; `mapAuditTimeline`; `buildTimeline`; `drawerFacts`, `PaymentEvidence`; `OUTCOME_LABEL`, `OUTCOME_MONEY`, `OUTCOME_TONE`; `REASON_COPY` from `@/lib/domain/decision`; `describeApiError`; `ApiClient` methods `getAuditTimeline(id)`, `getReceiptByPaymentRequest(id)`, `getApproval(id)`.
- Produces: `export function PaymentDrawer(props: { tx: Transaction; api: ApiClient; live: boolean; onClose: () => void }): JSX.Element`. Mount with `key={tx.id}`.

- [ ] **Step 1: Write the component**

```tsx
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Button,
  DecisionBadge,
  Drawer,
  Facts,
  Notice,
  StatusBadge,
  Timeline,
  type TimelineStep,
} from "@/components/ui";
import type { ApiClient } from "@/lib/api/client";
import { describeApiError } from "@/lib/api/describeApiError";
import { REASON_COPY } from "@/lib/domain/decision";
import { formatAmount, formatUtc } from "@/lib/format";
import { mapAuditTimeline } from "./mapAuditTimeline";
import { OUTCOME_LABEL, OUTCOME_MONEY, OUTCOME_TONE } from "./outcome";
import { drawerFacts, type PaymentEvidence } from "./paymentDrawerModel";
import { buildTimeline } from "./timeline";
import type { Transaction } from "./types";

type Loaded =
  | { status: "loading" }
  | { status: "ready"; steps: TimelineStep[] | null; evidence: PaymentEvidence }
  | { status: "failed"; message: string; evidence: PaymentEvidence };

const NO_EVIDENCE: PaymentEvidence = { receipt: null, approval: null };

/** One payment's decision, reasons, approval, settlement and receipt. Mount per payment (key by id). */
export function PaymentDrawer({
  tx,
  api,
  live,
  onClose,
}: {
  tx: Transaction;
  api: ApiClient;
  live: boolean;
  onClose: () => void;
}) {
  const fetchable = live && Boolean(tx.paymentRequestId);
  const [state, setState] = useState<Loaded>(
    fetchable ? { status: "loading" } : { status: "ready", steps: null, evidence: NO_EVIDENCE },
  );

  useEffect(() => {
    if (!fetchable || !tx.paymentRequestId) return;
    const paymentRequestId = tx.paymentRequestId;
    let cancelled = false;
    (async () => {
      // The timeline is required. A missing receipt (BLOCK, unsettled) or approval is a normal state.
      const [timeline, receipt, approval] = await Promise.allSettled([
        api.getAuditTimeline(paymentRequestId),
        api.getReceiptByPaymentRequest(paymentRequestId),
        tx.approvalId ? api.getApproval(tx.approvalId) : Promise.resolve(null),
      ]);
      if (cancelled) return;
      const evidence: PaymentEvidence = {
        receipt: receipt.status === "fulfilled" ? receipt.value : null,
        approval: approval.status === "fulfilled" ? approval.value : null,
      };
      if (timeline.status === "fulfilled") {
        setState({ status: "ready", steps: mapAuditTimeline(timeline.value), evidence });
      } else {
        const failure = describeApiError(timeline.reason, { mode: "loading", subject: "audit trail" });
        setState({ status: "failed", message: failure.text, evidence });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [api, fetchable, tx.paymentRequestId, tx.approvalId]);

  const evidence = state.status === "loading" ? NO_EVIDENCE : state.evidence;
  const steps = state.status === "ready" && state.steps ? state.steps : buildTimeline(tx);

  return (
    <Drawer label={`Payment ${tx.id}`} onRequestClose={onClose} onClosed={onClose} width="lg">
      <div className="space-y-6 p-5 sm:p-7">
        <header className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-2">
              <DecisionBadge decision={tx.decision} />
              <StatusBadge tone={OUTCOME_TONE[tx.outcome]}>{OUTCOME_LABEL[tx.outcome]}</StatusBadge>
            </p>
            <h2 className="mt-2 font-display text-xl font-semibold break-words">
              {tx.agentName} → {tx.providerName}
            </h2>
            <p className="text-sm text-brand-muted">
              {formatAmount(tx.amount, tx.asset)} on {tx.network} · {formatUtc(tx.requestedAt)}
            </p>
          </div>
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
        </header>

        <p className="text-sm font-semibold">{OUTCOME_MONEY[tx.outcome]}</p>

        {tx.reasonCodes.length > 0 ? (
          <section aria-label="Why this decision">
            <h3 className="mb-2 font-display text-base font-semibold">Why</h3>
            <ul className="grid gap-1 text-sm">
              {tx.reasonCodes.map((code) => (
                <li key={code}>{REASON_COPY[code]}</li>
              ))}
            </ul>
          </section>
        ) : null}

        <Facts items={drawerFacts(tx, evidence)} />

        <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm font-semibold text-brand-indigo">
          {tx.approvalId && tx.outcome === "AWAITING_APPROVAL" ? (
            <Link href="/approvals" className="underline underline-offset-2">
              Decide in Approvals
            </Link>
          ) : null}
          <Link href={tx.agentId ? `/agents/${tx.agentId}` : "/agents"} className="underline underline-offset-2">
            {tx.agentName}
          </Link>
          {evidence.receipt || tx.txHash ? (
            <Link href="/trust" className="underline underline-offset-2">
              See receipt evidence
            </Link>
          ) : null}
        </div>

        <section aria-label="Audit timeline">
          <h3 className="mb-3 font-display text-base font-semibold">Audit timeline</h3>
          {state.status === "loading" ? (
            <p className="text-sm text-brand-muted" role="status">
              Loading audit trail…
            </p>
          ) : (
            <>
              {state.status === "failed" ? (
                <Notice tone="warning">{state.message} Showing a reconstructed trail from the ledger row.</Notice>
              ) : null}
              <Timeline label={`Audit timeline for ${tx.id}`} steps={steps} />
            </>
          )}
          {!live ? (
            <p className="mt-3 text-xs text-brand-muted">
              Demo data: this trail is reconstructed, not read from the audit log.
            </p>
          ) : null}
        </section>
      </div>
    </Drawer>
  );
}
```
Check `DecisionBadge`, `Button` variants (`secondary` exists per `FreezeAgentControl`) and `Notice` tones against their source if typecheck complains.

- [ ] **Step 2: Typecheck and lint**

Run: `npm run typecheck && npm run lint`
Expected: both clean (the component is not mounted yet; it only has to compile).

- [ ] **Step 3: Commit**

```bash
git add src/features/transactions/PaymentDrawer.tsx
git commit -m "feat(payments): add the payment drawer with decision, approval, settlement and receipt"
```

---

### Task 7: Wire the drawer into Payments

**Files:**
- Modify: `src/features/transactions/RequestRow.tsx`
- Modify: `src/features/transactions/TransactionsPage.tsx`

**Interfaces:**
- Consumes: `PaymentDrawer` (Task 6).
- Produces: `RequestRow` variants become `"compact"` (unchanged) and `"openable"` with props `{ tx: Transaction; variant: "openable"; selected: boolean; onOpen: (trigger: HTMLElement) => void }`.

- [ ] **Step 1: Simplify `RequestRow.tsx`**

Replace the `expandable` variant with `openable`. Keep the compact variant exactly as it is. The openable row is the existing header `<button>` only (the same grid and badges), without `aria-expanded`/`aria-controls`/`panelId`, the chevron and the inline panel. Use:
```tsx
<button
  type="button"
  onClick={(event) => props.onOpen(event.currentTarget)}
  aria-haspopup="dialog"
  aria-current={props.selected ? "true" : undefined}
  className="..."  /* the existing class list from the old header button */
>
```
Replace the chevron text with `<span aria-hidden="true" className="ml-2 inline-block">›</span><span className="sr-only"> Open details</span>`. Delete the now-unused imports (`useId`, `Facts`, `Timeline`, `TimelineStep`, `Link` only if the compact variant no longer needs it: it does, keep `Link`; `buildTimeline`, `shortHash`, `OUTCOME_MONEY` go if unused). Keep `id={`tx-${tx.id}`}` on the `<li>`.

- [ ] **Step 2: Rewrite the selection and fetching parts of `TransactionsPage.tsx`**

Read the file. Then:
1. Delete `auditByTx`, `auditAttempted`, the whole "When a live row opens, fetch audit timeline + freshest receipt" effect, and the deep-link scroll effect (the drawer is modal, so scrolling the list behind it is pointless).
2. Delete the unused imports this leaves (`useRef` is re-used in step 3, `TimelineStep`, `mapAuditTimeline`).
3. Replace the `openId` initial state with a deep-link-only default so no payment opens unasked:
```tsx
const [openId, setOpenId] = useState<string | null>(() =>
  !live && INITIAL_TRANSACTIONS.some((t) => t.id === initialOpenId) ? (initialOpenId as string) : null,
);
const triggerRef = useRef<HTMLElement | null>(null);
```
4. In the live load, replace the `preferred` logic with: `if (initialOpenId && mapped.some((t) => t.id === initialOpenId)) setOpenId(initialOpenId);`
5. Return focus when the drawer closes, mirroring `ServicesPage`:
```tsx
useEffect(() => {
  if (openId === null) triggerRef.current?.focus();
}, [openId]);
```
6. Render rows as openable and mount the drawer after the list:
```tsx
{visible.map((tx) => (
  <RequestRow
    key={tx.id}
    tx={tx}
    variant="openable"
    selected={openId === tx.id}
    onOpen={(trigger) => {
      triggerRef.current = trigger;
      setOpenId(tx.id);
    }}
  />
))}
```
```tsx
{openTx ? (
  <PaymentDrawer key={openTx.id} tx={openTx} api={api} live={live} onClose={() => setOpenId(null)} />
) : null}
```
with `const openTx = transactions.find((t) => t.id === openId) ?? null;` defined next to `visible`, and `import { PaymentDrawer } from "./PaymentDrawer";`.
7. Update `PageHeader` `next` to `Open any row to see why it was decided and what happened next.`

- [ ] **Step 3: Check for other users of the removed variant**

Run: `grep -rn "variant=\"expandable\"\|RequestRow" src --include=*.tsx`
Expected: only `RecentRequests.tsx` (compact) and `TransactionsPage.tsx` (openable). Fix any other.

- [ ] **Step 4: Run all checks**

Run: `npm run typecheck && npm run lint && npm test`
Expected: all green. Then `git checkout -- tsconfig.tsbuildinfo next-env.d.ts`.

- [ ] **Step 5: Commit**

```bash
git add src/features/transactions/RequestRow.tsx src/features/transactions/TransactionsPage.tsx
git commit -m "feat(payments): open a payment in a side drawer instead of expanding the row"
```

---

### Task 8: Spec corrections, browser verification, and final checks

**Files:**
- Modify: `docs/specs/2026-11-13-payments-drawer-and-audit-design.md`

- [ ] **Step 1: Correct the spec where the API differs**

Edit the spec (sections 3 and 4) so it matches what was built:
- §3 timeline line: the live audit timeline has five steps (`request`, `preflight`, `approval`, `payment`, `receipt`); the drawer shows them as returned, and the policy version appears in the facts. The demo and fallback trail uses the seven-step reconstruction from `timeline.tsx`.
- §4 Policy changes: the policy API has no anchor field, so the section shows version, status, publisher, time and hash only.

- [ ] **Step 2: Start the app and check in a browser**

Run `npm run dev` in the background (use port 3000 if another dev server already owns it). Use the claude-in-chrome tools against `http://localhost:3000` with the local backend at `http://localhost:4000`. Verify and record each:
1. `/transactions`: clicking a row opens the drawer; Esc closes it and focus returns to the row.
2. `/transactions?tx=<id>` opens the drawer for that payment; a made-up id shows the "not found" notice and no drawer.
3. A BLOCK payment: drawer says "No funds moved", timeline shows skipped steps, no receipt or anchor rows.
4. A settled payment: receipt hash and anchor appear.
5. Failure path: in the browser, block `/v1/audit/timeline/*` (or stop the backend), open a row: the warning shows and a reconstructed trail still renders.
6. At 390px wide the drawer fits with no horizontal scroll.
7. `/trust`: Incidents, Blocked and held payments, Policy changes, Receipt evidence appear in that order. Stop all payments from the header, then reload `/trust`: the incident shows under Incidents once and not again in the risk list. Resume payments afterwards.
8. Signed in as a Reviewer, `/trust` renders.
Clear every incident you opened.

- [ ] **Step 3: Full checks**

Run: `npm run typecheck && npm run lint && npm test && npm run build`
Expected: all pass. Then `git checkout -- tsconfig.tsbuildinfo next-env.d.ts`.

- [ ] **Step 4: Commit the spec and report**

```bash
git add docs/specs/2026-11-13-payments-drawer-and-audit-design.md
git commit -m "docs: align the payments drawer and audit spec with the API"
git status --short
```
Expected: `git status --short` shows only the 13 out-of-scope files. Report the browser results and ask the user before pushing or opening a PR.
