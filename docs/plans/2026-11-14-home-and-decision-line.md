# Home rebuild and Decision line Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild Home so Needs attention leads, a flat figure strip summarises today, and the latest requests show a Decision line; add a first-run checklist.

**Architecture:** Pure, tested units (`buildDecisionLine`, `buildAttention`, `firstRunSteps`) feed small presentational components. `OverviewPage` keeps fetching and composes them. Policy-based attention items load each agent's policies after the main data and tolerate per-agent failure.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript, Tailwind v4 tokens, `node:test` via `tsx --test`.

**Spec:** `docs/specs/2026-11-14-home-and-decision-line-design.md`

## Global Constraints

- Next.js 16 has breaking changes; check `node_modules/next/dist/docs/` before using unfamiliar APIs. API calls go through the typed `ApiClient`. Never print or read `.env` files.
- The browser does not decide payments. Thresholds on Home (80% budget, 7-day expiry) are display-only; copy must not claim what the backend will do.
- A failed load never reads as empty or "all clear". Loading, empty, success, validation, permission and dependency-failure states are each considered.
- State is never colour-only: every mark has a word or sr-only text.
- Visual rules on Home: 12px panels (`rounded-xl`), 8px controls, 1px borders, no frosted glass, no `CountUp`, no `rise` stagger, no gradient tiles, no arrow glyphs in buttons, shadow only on the featured attention card, one-sentence page description. Do not restyle global `Card`/glass classes.
- Commit messages: no `Co-Authored-By` trailer, no Claude footer.
- After `tsc`/build run `git checkout -- tsconfig.tsbuildinfo next-env.d.ts`. Typecheck errors only inside gitignored `.next/types` are environmental; the bar is zero errors under `src/`.
- Do not touch unrelated uncommitted files.

---

### Task 1: Decision line (mapping, component, Home rows)

**Files:**
- Create: `src/features/transactions/decisionLine.ts`, `src/features/transactions/decisionLine.test.ts`, `src/components/ui/DecisionLine.tsx`
- Modify: `src/components/ui/index.ts` (export `DecisionLine`), `src/features/transactions/RequestRow.tsx` (compact variant shows the line)

**Interfaces:**
- Produces: `type StepState = "done" | "pending" | "skipped" | "failed" | "unknown"`; `type DecisionLineStep = { id: "request" | "policy" | "decision" | "approval" | "settlement" | "receipt"; label: string; state: StepState; note?: string }`; `buildDecisionLine(tx: Transaction): DecisionLineStep[]` (always six steps in that order); `DecisionLine({ steps, label? })`.

- [ ] **Step 1: Write the failing test** `decisionLine.test.ts`

```ts
import assert from "node:assert/strict";
import test from "node:test";
import { INITIAL_TRANSACTIONS } from "./mockTransactions";
import { buildDecisionLine } from "./decisionLine";
import type { Transaction } from "./types";

const base = INITIAL_TRANSACTIONS[0];
const tx = (over: Partial<Transaction>): Transaction => ({
  ...base,
  approvalId: undefined,
  approvedBy: undefined,
  receiptHash: undefined,
  ...over,
});
const states = (t: Transaction) => buildDecisionLine(t).map((s) => `${s.id}:${s.state}`);

test("always six steps in order, with the policy version in the label", () => {
  const steps = buildDecisionLine(tx({ policyVersion: 3 }));
  assert.deepEqual(
    steps.map((s) => s.id),
    ["request", "policy", "decision", "approval", "settlement", "receipt"],
  );
  assert.equal(steps[1].label, "Policy v3");
});

test("ALLOW and settled with a receipt: approval skipped, rest done", () => {
  assert.deepEqual(
    states(tx({ decision: "ALLOW", outcome: "SETTLED", receiptHash: "0xabc" })),
    ["request:done", "policy:done", "decision:done", "approval:skipped", "settlement:done", "receipt:done"],
  );
});

test("settled without a receipt in the ledger shows receipt as unknown, not done", () => {
  const steps = buildDecisionLine(tx({ decision: "ALLOW", outcome: "SETTLED" }));
  assert.equal(steps[5].state, "unknown");
});

test("REVIEW awaiting approval: approval and settlement pending, receipt not reached", () => {
  assert.deepEqual(
    states(tx({ decision: "REVIEW", outcome: "AWAITING_APPROVAL" })),
    ["request:done", "policy:done", "decision:done", "approval:pending", "settlement:pending", "receipt:skipped"],
  );
});

test("REVIEW approved and settling: approval done, settlement pending", () => {
  const s = states(tx({ decision: "REVIEW", outcome: "APPROVED_SETTLING", approvedBy: "Priya" }));
  assert.equal(s[3], "approval:done");
  assert.equal(s[4], "settlement:pending");
});

test("REVIEW rejected and expired fail at approval and say no funds moved", () => {
  for (const outcome of ["REJECTED", "EXPIRED"] as const) {
    const steps = buildDecisionLine(tx({ decision: "REVIEW", outcome }));
    assert.equal(steps[3].state, "failed");
    assert.equal(steps[4].state, "skipped");
    assert.equal(steps[4].note, "No funds moved");
  }
});

test("BLOCK ends at the decision: approval, settlement and receipt are skipped", () => {
  const steps = buildDecisionLine(tx({ decision: "BLOCK", outcome: "REFUSED" }));
  assert.deepEqual(
    steps.map((s) => s.state),
    ["done", "done", "done", "skipped", "skipped", "skipped"],
  );
  assert.equal(steps[4].note, "No funds moved");
});

test("decision label names the decision in words", () => {
  assert.equal(buildDecisionLine(tx({ decision: "ALLOW" }))[2].label, "Allowed");
  assert.equal(buildDecisionLine(tx({ decision: "REVIEW" }))[2].label, "Held for review");
  assert.equal(buildDecisionLine(tx({ decision: "BLOCK" }))[2].label, "Blocked");
});
```

- [ ] **Step 2: Run to verify it fails**

Run: `npx tsx --test src/features/transactions/decisionLine.test.ts`
Expected: FAIL (module not found).

- [ ] **Step 3: Implement** `decisionLine.ts`

```ts
import type { Transaction } from "./types";

export type StepState = "done" | "pending" | "skipped" | "failed" | "unknown";

export type DecisionLineStep = {
  id: "request" | "policy" | "decision" | "approval" | "settlement" | "receipt";
  label: string;
  state: StepState;
  note?: string;
};

const DECISION_LABEL = { ALLOW: "Allowed", REVIEW: "Held for review", BLOCK: "Blocked" } as const;
const NO_FUNDS = "No funds moved";

/**
 * How far one ledger row got. Built only from fields already on the row; a step the ledger
 * cannot confirm is "unknown", never "done". Display only: the backend decided the payment.
 */
export function buildDecisionLine(tx: Transaction): DecisionLineStep[] {
  const steps: DecisionLineStep[] = [
    { id: "request", label: "Request", state: "done" },
    { id: "policy", label: `Policy v${tx.policyVersion}`, state: "done" },
    { id: "decision", label: DECISION_LABEL[tx.decision], state: "done" },
    approvalStep(tx),
    settlementStep(tx),
    receiptStep(tx),
  ];
  return steps;
}

function approvalStep(tx: Transaction): DecisionLineStep {
  const id = "approval" as const;
  if (tx.decision === "ALLOW") return { id, label: "Approval", state: "skipped", note: "Not needed" };
  if (tx.decision === "BLOCK") return { id, label: "Approval", state: "skipped" };
  switch (tx.outcome) {
    case "AWAITING_APPROVAL":
      return { id, label: "Approval", state: "pending", note: "Waiting" };
    case "APPROVED_SETTLING":
    case "SETTLED":
      return { id, label: "Approval", state: "done", note: "Approved" };
    case "REJECTED":
      return { id, label: "Approval", state: "failed", note: "Rejected" };
    case "EXPIRED":
      return { id, label: "Approval", state: "failed", note: "Expired" };
    default:
      return { id, label: "Approval", state: "skipped" };
  }
}

function settlementStep(tx: Transaction): DecisionLineStep {
  const id = "settlement" as const;
  switch (tx.outcome) {
    case "SETTLED":
      return { id, label: "Settlement", state: "done", note: "Settled" };
    case "APPROVED_SETTLING":
      return { id, label: "Settlement", state: "pending", note: "Settling" };
    case "AWAITING_APPROVAL":
      return { id, label: "Settlement", state: "pending", note: "Waiting for approval" };
    default:
      return { id, label: "Settlement", state: "skipped", note: NO_FUNDS };
  }
}

function receiptStep(tx: Transaction): DecisionLineStep {
  const id = "receipt" as const;
  if (tx.receiptHash) return { id, label: "Receipt", state: "done", note: "Issued" };
  if (tx.outcome === "SETTLED") return { id, label: "Receipt", state: "unknown", note: "Not in ledger" };
  return { id, label: "Receipt", state: "skipped" };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx tsx --test src/features/transactions/decisionLine.test.ts`
Expected: PASS.

- [ ] **Step 5: Component** `src/components/ui/DecisionLine.tsx`

```tsx
import type { DecisionLineStep, StepState } from "@/features/transactions/decisionLine";

const GLYPH: Record<StepState, string> = { done: "✓", pending: "…", skipped: "–", failed: "✕", unknown: "?" };
const WORD: Record<StepState, string> = {
  done: "Done",
  pending: "Waiting",
  skipped: "Not reached",
  failed: "Stopped",
  unknown: "Unknown",
};
const MARK: Record<StepState, string> = {
  done: "bg-ok-soft text-ok-ink",
  pending: "bg-warn-soft text-warn-ink",
  skipped: "bg-brand-ice text-brand-muted",
  failed: "bg-bad-soft text-bad-ink",
  unknown: "bg-brand-ice text-brand-muted",
};

/** How far a request got. An ordered list; state is a glyph plus a word, never colour alone. */
export function DecisionLine({ steps, label = "How far this request got" }: { steps: readonly DecisionLineStep[]; label?: string }) {
  return (
    <ol aria-label={label} className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs">
      {steps.map((step, index) => (
        <li key={step.id} className="flex items-center gap-1.5">
          {index > 0 ? <span aria-hidden="true" className="h-px w-2.5 bg-ink/15" /> : null}
          <span
            aria-hidden="true"
            className={`grid h-4 w-4 shrink-0 place-items-center rounded-full text-[0.65rem] font-bold ${MARK[step.state]}`}
          >
            {GLYPH[step.state]}
          </span>
          <span className={step.state === "skipped" || step.state === "unknown" ? "text-brand-muted" : "text-ink"}>
            {step.label}
            {step.note ? <span className="text-brand-muted"> · {step.note}</span> : null}
            <span className="sr-only"> ({WORD[step.state]})</span>
          </span>
        </li>
      ))}
    </ol>
  );
}
```

Add `export { DecisionLine } from "./DecisionLine";` to `src/components/ui/index.ts` (match the file's existing export style).

- [ ] **Step 6: Show it on Home rows.** In `RequestRow.tsx` compact variant, render `<DecisionLine steps={buildDecisionLine(tx)} />` in a full-width row under the existing content, inside the `Link` (add `className="basis-full pl-12"` wrapper div so it aligns under the name). Import `buildDecisionLine` from `./decisionLine` and `DecisionLine` from `@/components/ui`. The openable variant is unchanged.

- [ ] **Step 7: Verify and commit**

Run: `npx tsx --test src/features/transactions/*.test.ts`, `npx tsc --noEmit 2>&1 | grep "^src"` (expect no output), `npx eslint src/features/transactions src/components/ui`.
Then `git checkout -- tsconfig.tsbuildinfo next-env.d.ts` and
`git add src/features/transactions src/components/ui && git commit -m "feat(ui): add a Decision line showing how far a request got"`

---

### Task 2: buildAttention (pure)

**Files:**
- Create: `src/features/dashboard/buildAttention.ts`, `src/features/dashboard/buildAttention.test.ts`

**Interfaces:**
- Consumes: `Agent` (`@/features/agents/types`: `id`, `name`, `status`), `AgentPolicy` (`@/features/policies/types`), `Transaction`, `asSentence` from `@/features/incidents/incidentRules`, `toNumber` from `@/lib/format`.
- Produces:

```ts
export type AttentionItem = { id: string; text: string; href: string; cta: string };
export type AttentionInput = {
  now: Date;
  /** UTC day, YYYY-MM-DD, for "today" spend. */
  day: string;
  agents: readonly Pick<Agent, "id" | "name" | "status">[];
  pendingCount: number;
  agentIncidents: readonly { id: string; agentId: string; summary: string }[];
  degradedProviders: readonly string[];
  transactions: readonly Transaction[];
  /** Only policies that loaded. */
  policies: readonly AgentPolicy[];
};
export const BUDGET_WARN_RATIO = 0.8;
export const EXPIRY_WARN_DAYS = 7;
export function buildAttention(input: AttentionInput): AttentionItem[];
```

Order of items: agent incidents first, then pending approvals, then paused agents, degraded providers, expiring policies, budget near limit.

- [ ] **Step 1: Write the failing test** `buildAttention.test.ts`

```ts
import assert from "node:assert/strict";
import test from "node:test";
import { INITIAL_POLICIES } from "@/features/policies/mockPolicies";
import type { AgentPolicy } from "@/features/policies/types";
import { INITIAL_TRANSACTIONS } from "@/features/transactions/mockTransactions";
import type { Transaction } from "@/features/transactions/types";
import { buildAttention, type AttentionInput } from "./buildAttention";

const NOW = new Date("2026-11-14T12:00:00Z");
const DAY = "2026-11-14";
const agent = { id: "agt_1", name: "Atlas", status: "ACTIVE" as const };

const policyWith = (rules: Partial<AgentPolicy["versions"][number]["rules"]>): AgentPolicy => {
  const src = INITIAL_POLICIES[0];
  return {
    ...src,
    agentId: "agt_1",
    agentName: "Atlas",
    versions: [
      { ...src.versions[0], status: "ACTIVE", rules: { ...src.versions[0].rules, expiresAt: "", ...rules } },
    ],
  };
};

const input = (over: Partial<AttentionInput> = {}): AttentionInput => ({
  now: NOW,
  day: DAY,
  agents: [agent],
  pendingCount: 0,
  agentIncidents: [],
  degradedProviders: [],
  transactions: [],
  policies: [],
  ...over,
});

const settled = (amount: string, over: Partial<Transaction> = {}): Transaction => ({
  ...INITIAL_TRANSACTIONS[0],
  agentId: "agt_1",
  agentName: "Atlas",
  outcome: "SETTLED",
  requestedAt: `${DAY}T09:00:00Z`,
  amount,
  ...over,
});

test("nothing to flag returns an empty list", () => {
  assert.deepEqual(buildAttention(input()), []);
});

test("pending approvals, paused agents and degraded providers are listed with links", () => {
  const items = buildAttention(
    input({
      pendingCount: 2,
      agents: [{ ...agent, status: "PAUSED" }],
      degradedProviders: ["Lumen Reports"],
    }),
  );
  assert.deepEqual(
    items.map((i) => i.href),
    ["/approvals", "/agents", "/services?q=Lumen%20Reports"],
  );
  assert.match(items[0].text, /^2 payments are waiting/);
});

test("an agent incident comes first and links to the agent", () => {
  const items = buildAttention(
    input({ pendingCount: 1, agentIncidents: [{ id: "inc_1", agentId: "agt_1", summary: "wallet drained" }] }),
  );
  assert.equal(items[0].href, "/agents/agt_1");
  assert.match(items[0].text, /^Atlas is frozen/);
});

test("a policy expiring in exactly 7 days is flagged; 8 days is not", () => {
  const in7 = new Date(NOW.getTime() + 7 * 86_400_000).toISOString();
  const in8 = new Date(NOW.getTime() + 8 * 86_400_000).toISOString();
  assert.equal(buildAttention(input({ policies: [policyWith({ expiresAt: in7 })] })).length, 1);
  assert.equal(buildAttention(input({ policies: [policyWith({ expiresAt: in8 })] })).length, 0);
});

test("an already expired policy says expired; no or unparseable expiry is ignored", () => {
  const items = buildAttention(input({ policies: [policyWith({ expiresAt: "2026-11-01T00:00:00Z" })] }));
  assert.match(items[0].text, /expired/);
  assert.equal(items[0].href, "/policies");
  assert.equal(buildAttention(input({ policies: [policyWith({ expiresAt: "" })] })).length, 0);
  assert.equal(buildAttention(input({ policies: [policyWith({ expiresAt: "not a date" })] })).length, 0);
});

test("only the ACTIVE policy version is considered for expiry", () => {
  const p = policyWith({ expiresAt: "2026-11-01T00:00:00Z" });
  p.versions[0].status = "SUPERSEDED";
  assert.equal(buildAttention(input({ policies: [p] })).length, 0);
});

test("budget: 80% of the daily budget is flagged, just under is not", () => {
  const rules = { dailyBudget: "10.00", asset: "USDC", network: "eip155:84532" };
  const policies = [policyWith(rules)];
  const at = (amount: string) =>
    buildAttention(input({ policies, transactions: [settled(amount, { asset: "USDC", network: "eip155:84532" })] }));
  assert.equal(at("8.00").length, 1);
  assert.match(at("8.00")[0].text, /80%/);
  assert.equal(at("7.99").length, 0);
});

test("budget ignores other assets, other networks, unsettled rows, other days and zero budgets", () => {
  const rules = { dailyBudget: "10.00", asset: "USDC", network: "eip155:84532" };
  const ok = { asset: "USDC", network: "eip155:84532" };
  const policies = [policyWith(rules)];
  const run = (t: Transaction) => buildAttention(input({ policies, transactions: [t] })).length;
  assert.equal(run(settled("9.00", { ...ok, asset: "DAI" })), 0);
  assert.equal(run(settled("9.00", { ...ok, network: "eip155:8453" })), 0);
  assert.equal(run(settled("9.00", { ...ok, outcome: "REFUSED" })), 0);
  assert.equal(run(settled("9.00", { ...ok, requestedAt: "2026-11-13T09:00:00Z" })), 0);
  assert.equal(
    buildAttention(input({ policies: [policyWith({ ...rules, dailyBudget: "0" })], transactions: [settled("9.00", ok)] })).length,
    0,
  );
});

test("spend matches an agent by id, or by name when the row has no id", () => {
  const rules = { dailyBudget: "10.00", asset: "USDC", network: "eip155:84532" };
  const row = settled("9.00", { asset: "USDC", network: "eip155:84532", agentId: undefined, agentName: "Atlas" });
  assert.equal(buildAttention(input({ policies: [policyWith(rules)], transactions: [row] })).length, 1);
});
```

- [ ] **Step 2: Run to verify it fails.** `npx tsx --test src/features/dashboard/buildAttention.test.ts` — expect FAIL (module not found).

- [ ] **Step 3: Implement** `buildAttention.ts`

```ts
import type { Agent } from "@/features/agents/types";
import { asSentence } from "@/features/incidents/incidentRules";
import type { AgentPolicy } from "@/features/policies/types";
import type { Transaction } from "@/features/transactions/types";
import { toNumber } from "@/lib/format";

export type AttentionItem = { id: string; text: string; href: string; cta: string };

export type AttentionInput = {
  now: Date;
  day: string;
  agents: readonly Pick<Agent, "id" | "name" | "status">[];
  pendingCount: number;
  agentIncidents: readonly { id: string; agentId: string; summary: string }[];
  degradedProviders: readonly string[];
  transactions: readonly Transaction[];
  policies: readonly AgentPolicy[];
};

export const BUDGET_WARN_RATIO = 0.8;
export const EXPIRY_WARN_DAYS = 7;
const DAY_MS = 86_400_000;

/**
 * What needs a person. Display-only thresholds: the backend decides every payment, so the copy
 * states facts (spent, expires) and never what the backend will do.
 */
export function buildAttention(input: AttentionInput): AttentionItem[] {
  const { now, day, agents, pendingCount, agentIncidents, degradedProviders, transactions, policies } = input;
  const items: AttentionItem[] = [];

  for (const incident of agentIncidents) {
    const name = agents.find((a) => a.id === incident.agentId)?.name ?? "An agent";
    items.push({
      id: incident.id,
      text: `${name} is frozen: ${asSentence(incident.summary)} Its new payment requests are blocked.`,
      href: `/agents/${incident.agentId}`,
      cta: "Open agent",
    });
  }

  if (pendingCount > 0) {
    items.push({
      id: "approvals",
      text: `${pendingCount} payment${pendingCount === 1 ? " is" : "s are"} waiting for a decision. Nothing settles until someone reviews.`,
      href: "/approvals",
      cta: "Review now",
    });
  }

  for (const agent of agents) {
    if (agent.status === "PAUSED") {
      items.push({
        id: `paused-${agent.id}`,
        text: `${agent.name} is paused. Its payment requests fail closed.`,
        href: "/agents",
        cta: "Open agents",
      });
    }
  }

  for (const name of degradedProviders) {
    items.push({
      id: `provider-${name}`,
      text: `${name} needs attention. Payments may be paused or fail.`,
      href: `/services?q=${encodeURIComponent(name)}`,
      cta: "Review in catalog",
    });
  }

  for (const policy of policies) {
    const active = policy.versions.find((v) => v.status === "ACTIVE");
    if (!active) continue;
    const rules = active.rules;

    const expires = rules.expiresAt ? Date.parse(rules.expiresAt) : Number.NaN;
    if (!Number.isNaN(expires) && expires - now.getTime() <= EXPIRY_WARN_DAYS * DAY_MS) {
      const when = new Date(expires).toISOString().slice(0, 10);
      items.push({
        id: `expiry-${policy.agentId}`,
        text:
          expires <= now.getTime()
            ? `${policy.agentName}'s spending rules (v${active.version}) expired on ${when}. Review them.`
            : `${policy.agentName}'s spending rules (v${active.version}) expire on ${when}. Review them before then.`,
        href: "/policies",
        cta: "Open spending rules",
      });
    }

    const budget = toNumber(rules.dailyBudget);
    if (budget > 0) {
      const agent = agents.find((a) => a.id === policy.agentId);
      const spent = transactions
        .filter(
          (tx) =>
            tx.outcome === "SETTLED" &&
            tx.requestedAt.startsWith(day) &&
            tx.asset === rules.asset &&
            tx.network === rules.network &&
            (tx.agentId ? tx.agentId === policy.agentId : tx.agentName === (agent?.name ?? policy.agentName)),
        )
        .reduce((sum, tx) => sum + toNumber(tx.amount), 0);
      if (spent / budget >= BUDGET_WARN_RATIO) {
        items.push({
          id: `budget-${policy.agentId}`,
          text: `${policy.agentName} has settled ${Math.floor((spent / budget) * 100)}% of its ${rules.dailyBudget} ${rules.asset} daily budget today.`,
          href: `/agents/${policy.agentId}`,
          cta: "Open agent",
        });
      }
    }
  }

  return items;
}
```

If `asSentence` rejects a plain string or `Agent` has no `PAUSED` status literal, read those definitions and adapt the call (not the tests' intent).

- [ ] **Step 4: Run test to verify it passes.** Same command; expect PASS. Check that the 80% test text matches (`Math.floor(80%)` = 80).

- [ ] **Step 5: Verify and commit.** `npx tsc --noEmit 2>&1 | grep "^src"` (no output), `npx eslint src/features/dashboard`, restore `tsconfig.tsbuildinfo next-env.d.ts`, then
`git add src/features/dashboard/buildAttention*.ts && git commit -m "feat(dashboard): build Needs attention items incl. expiring policies and near-limit budgets"`

---

### Task 3: First-run checklist (pure + component)

**Files:**
- Create: `src/features/dashboard/firstRunSteps.ts`, `src/features/dashboard/firstRunSteps.test.ts`, `src/features/dashboard/FirstRunChecklist.tsx`

**Interfaces:**
- Produces:

```ts
export type FirstRunState = "done" | "todo" | "unknown";
export type FirstRunStep = { id: "agent" | "policy" | "request"; label: string; href: string; state: FirstRunState };
export function firstRunSteps(input: {
  agentCount: number;
  /** null when the policies could not be loaded. */
  agentsWithActivePolicy: number | null;
  requestCount: number;
}): FirstRunStep[];
export const firstRunComplete = (steps: readonly FirstRunStep[]) => steps.every((s) => s.state === "done");
```
`FirstRunChecklist({ steps, canLink })` where `canLink(href): boolean` decides whether a step renders as a link.

- [ ] **Step 1: Failing test** `firstRunSteps.test.ts`

```ts
import assert from "node:assert/strict";
import test from "node:test";
import { firstRunComplete, firstRunSteps } from "./firstRunSteps";

const states = (i: Parameters<typeof firstRunSteps>[0]) => firstRunSteps(i).map((s) => s.state);

test("a fresh workspace has three open steps", () => {
  assert.deepEqual(states({ agentCount: 0, agentsWithActivePolicy: 0, requestCount: 0 }), ["todo", "todo", "todo"]);
});

test("steps tick from data", () => {
  assert.deepEqual(states({ agentCount: 1, agentsWithActivePolicy: 1, requestCount: 0 }), ["done", "done", "todo"]);
  assert.equal(firstRunComplete(firstRunSteps({ agentCount: 1, agentsWithActivePolicy: 1, requestCount: 4 })), true);
});

test("an unloaded policy count is unknown and never completes the checklist", () => {
  const steps = firstRunSteps({ agentCount: 1, agentsWithActivePolicy: null, requestCount: 3 });
  assert.equal(steps[1].state, "unknown");
  assert.equal(firstRunComplete(steps), false);
});

test("with no agents the policy step is todo even if the count could not load", () => {
  assert.equal(firstRunSteps({ agentCount: 0, agentsWithActivePolicy: null, requestCount: 0 })[1].state, "todo");
});
```

- [ ] **Step 2: Run to verify it fails.** `npx tsx --test src/features/dashboard/firstRunSteps.test.ts`

- [ ] **Step 3: Implement** `firstRunSteps.ts`

```ts
export type FirstRunState = "done" | "todo" | "unknown";
export type FirstRunStep = { id: "agent" | "policy" | "request"; label: string; href: string; state: FirstRunState };

export function firstRunSteps(input: {
  agentCount: number;
  agentsWithActivePolicy: number | null;
  requestCount: number;
}): FirstRunStep[] {
  const { agentCount, agentsWithActivePolicy, requestCount } = input;
  const policyState: FirstRunState =
    agentCount === 0 ? "todo" : agentsWithActivePolicy === null ? "unknown" : agentsWithActivePolicy > 0 ? "done" : "todo";
  return [
    { id: "agent", label: "Create an agent", href: "/agents", state: agentCount > 0 ? "done" : "todo" },
    { id: "policy", label: "Set a spending rule for it", href: "/policies", state: policyState },
    {
      id: "request",
      label: "Send a test payment request from your agent and see it in Payments",
      href: "/transactions",
      state: requestCount > 0 ? "done" : "todo",
    },
  ];
}

export const firstRunComplete = (steps: readonly FirstRunStep[]): boolean => steps.every((s) => s.state === "done");
```

- [ ] **Step 4: Run test; expect PASS.**

- [ ] **Step 5: Component** `FirstRunChecklist.tsx`

```tsx
import Link from "next/link";
import type { FirstRunStep } from "./firstRunSteps";

const WORD = { done: "Done", todo: "To do", unknown: "Could not check" } as const;
const GLYPH = { done: "✓", todo: "", unknown: "?" } as const;

/** Three steps that tick from real data. AERI is allowed here (spec §6.2 rule 7) but not required. */
export function FirstRunChecklist({
  steps,
  canLink,
}: {
  steps: readonly FirstRunStep[];
  canLink: (href: string) => boolean;
}) {
  return (
    <section aria-labelledby="first-run-title" className="rounded-xl border border-ink/10 bg-white p-5">
      <h2 id="first-run-title" className="font-display text-lg font-bold tracking-tight text-brand-indigo">
        Get your first payment decided
      </h2>
      <ol className="mt-3 grid gap-2">
        {steps.map((step) => (
          <li key={step.id} className="flex items-center gap-3 text-sm">
            <span
              aria-hidden="true"
              className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border text-xs font-bold ${
                step.state === "done" ? "border-transparent bg-ok-soft text-ok-ink" : "border-ink/20 text-brand-muted"
              }`}
            >
              {GLYPH[step.state]}
            </span>
            {canLink(step.href) && step.state !== "done" ? (
              <Link href={step.href} className="font-semibold text-brand-indigo underline underline-offset-2">
                {step.label}
              </Link>
            ) : (
              <span className={step.state === "done" ? "text-brand-muted" : ""}>{step.label}</span>
            )}
            <span className="sr-only"> ({WORD[step.state]})</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
```

- [ ] **Step 6: Verify and commit.** tests, tsc (no `src` errors), eslint, restore tsbuildinfo, then
`git add src/features/dashboard/firstRunSteps* src/features/dashboard/FirstRunChecklist.tsx && git commit -m "feat(dashboard): add a first-run checklist that ticks from real data"`

---

### Task 4: Flat FigureStrip

**Files:**
- Modify: `src/components/ui/FigureStrip.tsx`

- [ ] **Step 1:** Replace the `<dl>` class `glass-thin grid grid-cols-2 gap-y-4 rounded-2xl px-2 py-4 sm:grid-cols-4 sm:divide-x sm:divide-ink/5` with `grid grid-cols-2 gap-y-4 rounded-xl border border-ink/10 bg-white px-2 py-4 sm:grid-cols-4 sm:divide-x sm:divide-ink/10`. Keep the `Figure` type and item markup. Make `value` accept `ReactNode` (`value: number | string` stays valid; change the type to `number | string | ReactNode` is unnecessary: keep `number | string`, Home passes strings).

- [ ] **Step 2: Verify and commit.** `npx tsc --noEmit 2>&1 | grep "^src"` (none), `npx eslint src/components/ui`. Browser check of Approvals, Policies and Services is done in Task 6. Commit:
`git add src/components/ui/FigureStrip.tsx && git commit -m "style(ui): flatten FigureStrip to a bordered panel"`

---

### Task 5: Rebuild Home

**Files:**
- Modify: `src/features/dashboard/OverviewPage.tsx` (rewrite body), `src/app/(dashboard)/overview/page.tsx` (pass `role`)
- Delete: `src/features/dashboard/OverviewHero.tsx`, `src/features/dashboard/HowItWorks.tsx`; delete `overviewAeriMood.ts` and `overviewAeriMood.test.ts`, `DecisionSplit.tsx` only if `grep` shows nothing else imports them (else keep).

**Interfaces:**
- Consumes: Tasks 1-4 (`RecentRequests` already renders decision lines through `RequestRow`; `buildAttention`; `firstRunSteps`, `firstRunComplete`, `FirstRunChecklist`; `FigureStrip`).
- Produces: `OverviewPage({ workspaceId, role })`.

- [ ] **Step 1: Route.** In `src/app/(dashboard)/overview/page.tsx` pass `role={session?.role ?? "owner"}` and type the prop `role?: SessionRole` (`import type { SessionRole } from "@/lib/auth/types"`), same pattern as `agents/page.tsx`.

- [ ] **Step 2: Data.** Extend the page's `OverviewData` with `policies: AgentPolicy[]`, `policyFailures: number`, `now: Date`. Replace the single-policy fetch with a per-agent load after the main `Promise.all`:

```ts
const settledPolicies = await Promise.allSettled(
  agentRows.map(async (row) => mapAgentPolicies(row, await api.listPolicies(row.id))),
);
const policies = settledPolicies.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
const policyFailures = settledPolicies.length - policies.length;
```
Demo data: `policies: INITIAL_POLICIES`, `policyFailures: 0`, `now: new Date(`${DEMO_DAY}T23:59:59Z`)`. Live: `now: new Date()`. The existing whole-page loading and retryable failure handling stay as they are.

- [ ] **Step 3: Compute.** Remove the hero/budget-bar, spend-by-agent, `spendTrail`, `degraded` inline attention building. Keep `today`, `settled`, `settledTotals`, `points`, `chartAsset`, `asOf`. Build attention with `buildAttention({ now, day, agents, pendingCount: pending.length, agentIncidents: incidents.filter(i => i.status === "ACTIVE" && i.agentId !== null).map(i => ({ id: i.id, agentId: i.agentId as string, summary: i.summary })), degradedProviders: [...new Set(services.filter(s => s.health !== "HEALTHY" || s.apiStatus === "PAUSED").map(s => s.providerName))], transactions, policies })`. Compute `agentsWithActivePolicy = policyFailures > 0 ? null : policies.filter(p => p.versions.some(v => v.status === "ACTIVE")).length` and `steps = firstRunSteps({ agentCount: agents.length, agentsWithActivePolicy, requestCount: transactions.length })`.

- [ ] **Step 4: Render** (single column, `space-y-8`), using `can(role, perm)` from `@/lib/auth/permissions` for `canLink` and for attention links (`/approvals` needs `APPROVALS_READ`, `/agents*` `AGENTS_READ`, `/policies` `POLICIES_READ`, `/services*` `PROVIDERS_READ`, `/transactions` `PAYMENTS_READ`; otherwise render the CTA as plain text-less: omit the link and show the sentence only):
  1. `PageHeader title="Overview" description="What needs you, and what your agents asked to pay today."` (no `next`).
  2. A muted line: `As of {asOf} UTC (latest request) · Live workspace data | Sample data, no funds sent`.
  3. Needs attention: when `attention.length > 0`, a `section` with heading "Needs attention" and a `{n} open` badge; panel `rounded-xl border border-ink/10 bg-white shadow-[0_1px_2px_#192b7814]`, rows `flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3.5`, text `text-sm`, CTA as a `Link` styled `inline-flex min-h-9 items-center rounded-lg px-3 text-sm font-semibold text-brand-indigo underline underline-offset-2` with no arrow glyph. Each row has a small "!" mark plus the sr-only word "Needs attention".
  4. When `attention.length === 0 && policyFailures === 0`: one calm line `Nothing needs you right now.`
  5. When `policyFailures > 0`: a `Notice tone="warning"` "Couldn't check budgets and expiry for {policyFailures} agent{s}. Other items above are still accurate." (never combined with the calm line).
  6. `FigureStrip` items: `Active agents` (count), `Spent today` (`formatTotals(settledTotals, chartAsset)`), `Waiting for approval` (`pending.length`), `Requests today` (`today.length`).
  7. One panel: `ActivityChart` when `points.length > 0`, then `RecentRequests transactions={transactions} limit={5}` under it, with the "All payments" link in a heading row ("Recent requests", hint "Newest first. Each row shows how far it got.").
  8. `FirstRunChecklist` only when `!firstRunComplete(steps)`.
  No `CountUp`, `Stat`, `Sparkline`, `rise`, `Card tone=...`, `OverviewHero`, `HowItWorks`, or the agents panel remains.

- [ ] **Step 5: Clean up unused files** per the Files note above (delete only what `grep -rn` shows is no longer imported). Remove now-unused imports.

- [ ] **Step 6: Verify and commit.** `npm test` (all pass; if the deleted `overviewAeriMood.test.ts` was counted, totals drop accordingly), `npx tsc --noEmit 2>&1 | grep "^src"` (none), `npx eslint src`, restore `tsconfig.tsbuildinfo next-env.d.ts`, then
`git add -A src && git commit -m "feat(dashboard): rebuild Overview with attention first, decision lines and a first-run checklist"`

---

### Task 6: Browser verification (controller)

Not dispatched to an implementer. Run against the local backend and dev server, live then demo mode, at 360, 390, 768, 1024px:

- Overview order: header, attention (or calm line), figure strip, chart + rows with decision lines, checklist only while incomplete.
- A paused agent and a pending approval appear in attention with working links; a reviewer role sees no links to pages it cannot open.
- Decision lines: BLOCK ends "No funds moved"; unsettled shows pending; state readable without colour.
- Empty workspace shows the checklist; completed workspace hides it.
- Simulated policy-load failure shows the warning and not the calm line.
- Approvals, Policies and Services still look right with the flat `FigureStrip`.
- No hydration or console errors; no new horizontal page scroll (known `term-tip` overflow is pre-existing).
Record results in the ledger; fix failures through the normal fix loop.
