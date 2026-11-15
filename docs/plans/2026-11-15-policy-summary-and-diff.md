# Policy summary and version diff Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Show a plain-language summary of each policy and a field-by-field diff between versions in the policy drawer.

**Architecture:** Two pure functions (`describePolicy`, `diffPolicyVersions`) over the existing `PolicyRules`/`PolicyVersion` display types, a small `PolicyChanges` component, and an edit to `PolicyCard` to place them. No API calls or new state.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript, Tailwind v4 tokens, `node:test` via `tsx --test`.

**Spec:** `docs/specs/2026-11-15-policy-summary-and-diff-design.md`

## Global Constraints

- Next.js 16 has breaking changes; check `node_modules/next/dist/docs/` before using unfamiliar APIs. Never read or print `.env` files.
- Display only: do not recreate backend rules. Copy states what the rules say, never what the backend will do beyond them; the drawer says "The backend decides each payment."
- State is never colour-only; changes are words ("before" / "now"), not just an arrow. Semantic lists (`dl`/`ul`).
- Do not restyle global components. New UI uses flat panels (`rounded-lg`/`rounded-xl`, 1px `border-ink/10`), no `glass*`.
- Commit messages: no `Co-Authored-By` trailer, no Claude footer.
- After `tsc`/build run `git checkout -- tsconfig.tsbuildinfo next-env.d.ts`. The bar is zero typecheck errors under `src/`.
- Do not touch unrelated uncommitted files.

---

### Task 1: describePolicy (pure)

**Files:**
- Create: `src/features/policies/describePolicy.ts`, `src/features/policies/describePolicy.test.ts`

**Interfaces:**
- Consumes: `PolicyRules` from `./types` (`dailyBudget, perTxMax, approvalThreshold, asset, network, providerRule, categories, velocityLimit, expiresAt`, all strings; `expiresAt` is an ISO string or `""`).
- Produces: `describePolicy(rules: PolicyRules): string`; `formatPolicyDate(iso: string): string | null` (UTC, `31 Dec 2026`, `null` when empty or unparseable), reused by Task 2.

- [x] **Step 1: Write the failing test** `describePolicy.test.ts`

```ts
import assert from "node:assert/strict";
import test from "node:test";
import { describePolicy, formatPolicyDate } from "./describePolicy";
import type { PolicyRules } from "./types";

export const rules = (over: Partial<PolicyRules> = {}): PolicyRules => ({
  dailyBudget: "25.00",
  perTxMax: "20.00",
  approvalThreshold: "2.00",
  asset: "USDC",
  network: "Base Sepolia",
  providerRule: "Verified providers only",
  categories: "Data, Search, Reports",
  velocityLimit: "10 requests per hour",
  expiresAt: "2026-12-31T23:59:00.000Z",
  ...over,
});

test("describes a full policy in plain words", () => {
  assert.equal(
    describePolicy(rules()),
    "Allows payments up to 20.00 USDC each and 25.00 USDC a day on Base Sepolia. Verified providers only. Categories: Data, Search, Reports. Limited to 10 requests per hour. Payments above 2.00 USDC are held for a person to review. These rules stop applying on 31 Dec 2026.",
  );
});

test("any category and no velocity limit read naturally", () => {
  const text = describePolicy(rules({ categories: "Any", velocityLimit: "No velocity limit" }));
  assert.match(text, /Any category\./);
  assert.match(text, /No velocity limit\./);
  assert.doesNotMatch(text, /Limited to/);
});

test("deny and allow lists and the open case become sentences", () => {
  assert.match(describePolicy(rules({ providerRule: "Deny: Acme" })), /Deny: Acme\./);
  assert.match(describePolicy(rules({ providerRule: "Any provider (no allow/deny list)" })), /Any provider \(no allow\/deny list\)\./);
});

test("an empty expiry says there is none; an unparseable one is left out", () => {
  assert.match(describePolicy(rules({ expiresAt: "" })), /No expiry date\.$/);
  const text = describePolicy(rules({ expiresAt: "soon" }));
  assert.doesNotMatch(text, /expiry|stop applying/i);
});

test("formatPolicyDate is UTC day-month-year, or null", () => {
  assert.equal(formatPolicyDate("2026-12-31T23:59:00.000Z"), "31 Dec 2026");
  assert.equal(formatPolicyDate("2026-01-01T00:00:00Z"), "1 Jan 2026");
  assert.equal(formatPolicyDate(""), null);
  assert.equal(formatPolicyDate("nope"), null);
});
```

- [x] **Step 2: Run to verify it fails.** `npx tsx --test src/features/policies/describePolicy.test.ts` — expect FAIL (module not found).

- [x] **Step 3: Implement** `describePolicy.ts`

```ts
import type { PolicyRules } from "./types";

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

/** "31 Dec 2026" in UTC, or null when the value is empty or not a date. */
export function formatPolicyDate(iso: string): string | null {
  if (!iso) return null;
  const time = Date.parse(iso);
  return Number.isNaN(time) ? null : dateFormat.format(new Date(time));
}

/**
 * One paragraph saying what a policy's rules say. Display only: it never claims what the
 * backend will do beyond the stated rules.
 */
export function describePolicy(rules: PolicyRules): string {
  const { asset } = rules;
  const sentences = [
    `Allows payments up to ${rules.perTxMax} ${asset} each and ${rules.dailyBudget} ${asset} a day on ${rules.network}.`,
    `${rules.providerRule}.`,
    rules.categories === "Any" ? "Any category." : `Categories: ${rules.categories}.`,
    rules.velocityLimit.startsWith("No") ? `${rules.velocityLimit}.` : `Limited to ${rules.velocityLimit}.`,
    `Payments above ${rules.approvalThreshold} ${asset} are held for a person to review.`,
  ];
  if (!rules.expiresAt) {
    sentences.push("No expiry date.");
  } else {
    const day = formatPolicyDate(rules.expiresAt);
    if (day) sentences.push(`These rules stop applying on ${day}.`);
  }
  return sentences.join(" ");
}
```

- [x] **Step 4: Run test; expect PASS.** Then `npx tsc --noEmit 2>&1 | grep "^src"` (no output) and `npx eslint src/features/policies`.

- [ ] **Step 5: Commit.** Restore tsbuildinfo/next-env, then
`git add src/features/policies/describePolicy*.ts && git commit -m "feat(policies): describe a policy's rules in plain language"`

---

### Task 2: diffPolicyVersions (pure)

**Files:**
- Create: `src/features/policies/diffPolicyVersions.ts`, `src/features/policies/diffPolicyVersions.test.ts`

**Interfaces:**
- Consumes: `PolicyVersion`, `PolicyRules` from `./types`; `formatPolicyDate` from `./describePolicy`.
- Produces: `type RuleChange = { key: keyof PolicyRules; label: string; before: string; after: string }`; `diffPolicyVersions(older: PolicyVersion, newer: PolicyVersion): RuleChange[]`.

- [x] **Step 1: Write the failing test** `diffPolicyVersions.test.ts`

```ts
import assert from "node:assert/strict";
import test from "node:test";
import { diffPolicyVersions } from "./diffPolicyVersions";
import type { PolicyRules, PolicyVersion } from "./types";

const baseRules: PolicyRules = {
  dailyBudget: "15.00",
  perTxMax: "10.00",
  approvalThreshold: "2.00",
  asset: "USDC",
  network: "Base Sepolia",
  providerRule: "Verified providers only",
  categories: "Data, Search",
  velocityLimit: "10 requests per hour",
  expiresAt: "2026-12-31T23:59:00.000Z",
};
const version = (n: number, over: Partial<PolicyRules> = {}): PolicyVersion => ({
  version: n,
  status: "ACTIVE",
  publishedAt: "2026-11-02T14:00:00.000Z",
  publishedBy: "x",
  hash: "0x1",
  anchored: false,
  note: "",
  rules: { ...baseRules, ...over },
});

test("identical rules produce no changes", () => {
  assert.deepEqual(diffPolicyVersions(version(1), version(2)), []);
});

test("a money change is labelled and shown with the asset", () => {
  const changes = diffPolicyVersions(version(1), version(2, { dailyBudget: "25.00" }));
  assert.deepEqual(changes, [{ key: "dailyBudget", label: "Daily budget", before: "15.00 USDC", after: "25.00 USDC" }]);
});

test("several changes follow the fixed field order, not the order they changed in", () => {
  const changes = diffPolicyVersions(
    version(1),
    version(2, { categories: "Data, Search, Reports", perTxMax: "20.00", dailyBudget: "25.00" }),
  );
  assert.deepEqual(
    changes.map((c) => c.key),
    ["dailyBudget", "perTxMax", "categories"],
  );
});

test("text fields show their values as they are", () => {
  const [change] = diffPolicyVersions(version(1), version(2, { providerRule: "Allow: Acme" }));
  assert.deepEqual(change, { key: "providerRule", label: "Providers", before: "Verified providers only", after: "Allow: Acme" });
});

test("expiry shows dates, and an empty expiry reads as no expiry", () => {
  const [change] = diffPolicyVersions(version(1, { expiresAt: "" }), version(2));
  assert.equal(change.label, "Expires");
  assert.equal(change.before, "No expiry");
  assert.equal(change.after, "31 Dec 2026");
});

test("changing the asset is its own change, and money uses each version's own asset", () => {
  const changes = diffPolicyVersions(version(1), version(2, { asset: "DAI", perTxMax: "10.00" }));
  assert.ok(changes.some((c) => c.key === "asset" && c.before === "USDC" && c.after === "DAI"));
  const perTx = changes.find((c) => c.key === "perTxMax");
  assert.deepEqual(perTx && [perTx.before, perTx.after], ["10.00 USDC", "10.00 DAI"]);
});
```

- [x] **Step 2: Run to verify it fails.** `npx tsx --test src/features/policies/diffPolicyVersions.test.ts`

- [x] **Step 3: Implement** `diffPolicyVersions.ts`

```ts
import { formatPolicyDate } from "./describePolicy";
import type { PolicyRules, PolicyVersion } from "./types";

export type RuleChange = { key: keyof PolicyRules; label: string; before: string; after: string };

const FIELDS: { key: keyof PolicyRules; label: string }[] = [
  { key: "dailyBudget", label: "Daily budget" },
  { key: "perTxMax", label: "Per-payment max" },
  { key: "approvalThreshold", label: "Review above" },
  { key: "asset", label: "Asset" },
  { key: "network", label: "Network" },
  { key: "providerRule", label: "Providers" },
  { key: "categories", label: "Categories" },
  { key: "velocityLimit", label: "Velocity limit" },
  { key: "expiresAt", label: "Expires" },
];

const MONEY = new Set<keyof PolicyRules>(["dailyBudget", "perTxMax", "approvalThreshold"]);

function show(rules: PolicyRules, key: keyof PolicyRules): string {
  if (MONEY.has(key)) return `${rules[key]} ${rules.asset}`;
  if (key === "expiresAt") return formatPolicyDate(rules.expiresAt) ?? (rules.expiresAt || "No expiry");
  return rules[key];
}

/** Which rule fields differ between two versions. Metadata (note, publisher, hash) is not compared. Display only. */
export function diffPolicyVersions(older: PolicyVersion, newer: PolicyVersion): RuleChange[] {
  const changes: RuleChange[] = [];
  for (const { key, label } of FIELDS) {
    const before = show(older.rules, key);
    const after = show(newer.rules, key);
    if (before !== after) changes.push({ key, label, before, after });
  }
  return changes;
}
```

- [x] **Step 4: Run test; expect PASS.** `npx tsc --noEmit 2>&1 | grep "^src"` (none), `npx eslint src/features/policies`.

- [ ] **Step 5: Commit.** Restore tsbuildinfo/next-env, then
`git add src/features/policies/diffPolicyVersions*.ts && git commit -m "feat(policies): diff two policy versions field by field"`

---

### Task 3: Show them in the policy drawer

**Files:**
- Create: `src/features/policies/PolicyChanges.tsx`
- Modify: `src/features/policies/PolicyCard.tsx`

**Interfaces:**
- Consumes: `diffPolicyVersions`, `describePolicy`, `PolicyVersion`.
- Produces: `PolicyChanges({ older, newer }: { older: PolicyVersion | undefined; newer: PolicyVersion })`.

- [x] **Step 1: Component** `PolicyChanges.tsx`

```tsx
import { diffPolicyVersions } from "./diffPolicyVersions";
import type { PolicyVersion } from "./types";

/** What one version changed compared with the one before it. Words, not only arrows; display only. */
export function PolicyChanges({ older, newer }: { older: PolicyVersion | undefined; newer: PolicyVersion }) {
  if (!older) {
    return <p className="text-xs text-brand-muted">First version.</p>;
  }
  const changes = diffPolicyVersions(older, newer);
  return (
    <div>
      <p className="text-xs font-semibold tracking-wide text-brand-muted uppercase">Changes from v{older.version}</p>
      {changes.length === 0 ? (
        <p className="mt-1 text-sm text-brand-muted">No rule changes in this version (note only).</p>
      ) : (
        <dl className="mt-1.5 divide-y divide-ink/10 rounded-lg border border-ink/10 bg-white">
          {changes.map((change) => (
            <div key={change.key} className="grid gap-0.5 px-3 py-2 text-sm sm:grid-cols-[9rem_1fr] sm:gap-3">
              <dt className="text-brand-muted">{change.label}</dt>
              <dd className="min-w-0 break-words tabular-nums">
                {change.before} <span className="text-brand-muted">before,</span> <span className="font-semibold">{change.after}</span>{" "}
                <span className="text-brand-muted">now</span>
              </dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}
```

- [x] **Step 2: Edit `PolicyCard.tsx`.** Add imports `import { describePolicy } from "./describePolicy";` and `import { PolicyChanges } from "./PolicyChanges";`. Directly after the `Facts` block for `!isFirst` (the `<div className="mt-4"><Facts .../></div>` block) add:

```tsx
{!isFirst ? (
  <div className="mt-4 space-y-4">
    <p className="text-sm leading-relaxed">
      {describePolicy(current.rules)} <span className="text-brand-muted">The backend decides each payment.</span>
    </p>
    <PolicyChanges older={older[0]} newer={current} />
  </div>
) : null}
```
In the version-history `older.map(...)`, change the callback signature to `(version, index) =>` and, after the existing `<p className="mt-1 text-xs ...">` line inside each `<li>`, add `<div className="mt-2"><PolicyChanges older={older[index + 1]} newer={version} /></div>`. Change nothing else (editing form, hash line, notices stay).

- [x] **Step 3: Verify.** `npx tsc --noEmit 2>&1 | grep "^src"` (none), `npx eslint src/features/policies`, `npm test` (all pass). Confirm `PolicyDrawer` and `PoliciesPage` still compile unchanged.

- [ ] **Step 4: Commit.** Restore tsbuildinfo/next-env, then
`git add src/features/policies && git commit -m "feat(policies): show a plain-language summary and version changes in the policy drawer"`

---

### Task 4: Browser verification (controller)

Demo mode (`NEXT_PUBLIC_API_BASE_URL= npm run dev -- -p 3100` from Git Bash; restart the server first so server and client code match). On Spending rules open ResearchBot:
- a summary paragraph under the limits, ending "The backend decides each payment.";
- "Changes from v2" with budget and max changes in words (before/now);
- Version history entries each show "Changes from v{previous}" and the oldest says "First version";
- an agent with no policy shows no summary or diff; the edit form still opens and works;
- 390px width has no new horizontal scroll in the drawer; no console errors or hydration warnings.
Record results; failures go through the fix loop.
