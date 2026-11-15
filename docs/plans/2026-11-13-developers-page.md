# Developers Page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a `/developers` page (nav item gated on `preflight:run`) with a quickstart, a real preflight console showing raw request and response JSON, a searchable reason-code table, and honest locked API-keys and webhooks cards.

**Architecture:** Three pure, unit-tested modules hold the logic (`buildPreflightRequest`, `snippets`, `reasonCodeTable`). Small UI sections render them. `DevelopersPage` composes the sections, loads agents and providers once through the typed `ApiClient`, and gates on the role. The existing `/preflight` wizard is not touched.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript, Tailwind v4 tokens, node:test via `tsx` (`npm test`), the typed `ApiClient`.

**Spec:** `docs/specs/2026-11-13-developers-page-design.md` (read it and `AGENTS.md` first; the Next.js in this repo has breaking changes, check `node_modules/next/dist/docs/` before touching routing, metadata or the proxy).

## Global Constraints

- **No `Co-Authored-By` trailers** on commits and no Claude footers. Commit messages end at the body.
- Work on branch `feat/developers-page`. **`README.md` and `src/features/trust/TrustPage.tsx` are modified in the working tree by someone else: never touch, stage, stash, revert or checkout them.** Stage only the files named in your task, by explicit path. Never `git add -A` or `git add .`, never `git stash`.
- Never `git worktree remove --force` or delete a directory junction.
- API calls only through the typed `ApiClient`. UI permission checks are UX only; the backend is authoritative. Never expose secrets or API keys in the browser; there are no API keys yet, so show none and invent none.
- The console sends a **real** `POST /v1/preflight` in live mode (user decision) and says so in a banner before the first send. In demo mode (API not configured) the console is disabled with an explanation and shows **no simulated JSON**.
- Every section handles loading, empty, success, validation failure, permission denied, dependency failure. A failed list load is never shown as "none found".
- State is never colour-only. The server render and first client render must match (do not render `crypto.randomUUID()` or `Date.now()` during render; generate the idempotency key after mount).
- Do not change `src/features/preflight/*` or the `/preflight` route.
- Checks that must be green after every task: `npm run typecheck`, `npm run lint`, `npm test`. After `typecheck` or `build`, restore tool-rewritten files with `git checkout -- tsconfig.tsbuildinfo next-env.d.ts` (those two only).
- One test file: `npx tsx --test <path>`.

## File Structure

| File | Responsibility |
|---|---|
| `src/features/dashboard/nav.ts` (modify) | `"developers"` icon name, nav item |
| `src/features/dashboard/NavIcon.tsx` (modify) | Icon path for `developers` |
| `src/features/dashboard/nav.test.ts` (modify) | Developer role now sees `/developers`; protection test covers it |
| `src/proxy.ts` (modify) | `/developers/:path*` matcher entry |
| `src/app/(dashboard)/developers/page.tsx` (new) | Server route: session, role, workspace id |
| `src/features/developers/DevelopersPage.tsx` (new) | Composes sections; permission gate; loads agents and providers |
| `src/features/developers/buildPreflightRequest.ts` + `.test.ts` (new) | Pure: form to request body, validation |
| `src/features/developers/snippets.ts` + `.test.ts` (new) | Pure: curl and fetch snippets |
| `src/features/developers/reasonCodeTable.ts` + `.test.ts` (new) | Pure: `REASON_FIX`, rows, filter |
| `src/features/developers/ReasonCodesSection.tsx`, `LockedSection.tsx` (new) | UI |
| `src/features/developers/QuickstartSection.tsx`, `PreflightConsole.tsx` (new) | UI |

---

### Task 1: Nav item, route, proxy entry and page shell

**Files:**
- Modify: `src/features/dashboard/nav.ts`, `src/features/dashboard/NavIcon.tsx`, `src/features/dashboard/nav.test.ts`, `src/proxy.ts`
- Create: `src/app/(dashboard)/developers/page.tsx`, `src/features/developers/DevelopersPage.tsx`

**Interfaces:**
- Consumes: `WorkspacePermissions.PREFLIGHT_RUN`, `can(role, permission)` from `@/lib/auth/permissions`; `SessionRole` from `@/lib/auth/types`; `PageHeader`, `PermissionDenied` from `@/components/ui`; `getSession` from `@/lib/auth/get-session`.
- Produces: `DevelopersPage({ workspaceId, role }: { workspaceId: string; role: SessionRole })`.

- [ ] **Step 1: Update the nav tests first (they must fail)**

In `src/features/dashboard/nav.test.ts` change the developer expectation and add a Developers assertion:
```ts
  it("shows developers the build tools but not Approvals or Audit", () => {
    assert.deepEqual(hrefs("developer"), [
      "/overview",
      "/agents",
      "/policies",
      "/services",
      "/transactions",
      "/developers",
      "/settings",
    ]);
  });

  it("hides Developers from reviewers", () => {
    assert.ok(!hrefs("reviewer").includes("/developers"));
  });
```
(Replace the existing `"hides Approvals and Audit from developers"` test with the first one; leave the reviewer test as it is.) In the `route protection` block add:
```ts
  it("protects the developers page", () => {
    assert.ok(DASHBOARD_HREFS.includes("/developers"));
  });
```

- [ ] **Step 2: Run it and see it fail**

Run: `npx tsx --test src/features/dashboard/nav.test.ts`
Expected: FAIL (developer list lacks `/developers`).

- [ ] **Step 3: Add the nav item, icon and proxy entry**

`src/features/dashboard/nav.ts`: add `| "developers"` to `NavIconName`, and insert before the settings item:
```ts
  { href: "/developers", label: "Developers", icon: "developers", group: "Workspace", permission: WorkspacePermissions.PREFLIGHT_RUN },
```
`src/features/dashboard/NavIcon.tsx`: add to `PATHS`:
```ts
  developers: "M8.5 8 4 12l4.5 4M15.5 8 20 12l-4.5 4M13.5 5.5 10.5 18.5",
```
`src/proxy.ts`: add `"/developers/:path*",` to the `matcher` array (next to `"/settings/:path*"`).

- [ ] **Step 4: Create the route and the shell page**

`src/app/(dashboard)/developers/page.tsx`:
```tsx
import type { Metadata } from "next";
import { DevelopersPage } from "@/features/developers/DevelopersPage";
import { getSession } from "@/lib/auth/get-session";

export const metadata: Metadata = { title: "Developers — Aegora" };

export default async function Page() {
  const session = await getSession();
  return (
    <DevelopersPage
      workspaceId={session?.workspaceId ?? "ws_demo"}
      role={session?.role ?? "owner"}
    />
  );
}
```
`src/features/developers/DevelopersPage.tsx`:
```tsx
"use client";

import { PageHeader, PermissionDenied } from "@/components/ui";
import { can, WorkspacePermissions } from "@/lib/auth/permissions";
import type { SessionRole } from "@/lib/auth/types";

export function DevelopersPage({ workspaceId, role }: { workspaceId: string; role: SessionRole }) {
  void workspaceId;
  if (!can(role, WorkspacePermissions.PREFLIGHT_RUN)) {
    return (
      <PermissionDenied title="Developers is not available to your role">
        Sending test requests needs the developer, admin or owner role.
      </PermissionDenied>
    );
  }
  return (
    <section className="space-y-8">
      <PageHeader
        title="Developers"
        description="Everything you need to connect an agent: a quickstart, a real preflight console, and every decision and reason code explained."
        next="Pick an agent, send a preflight, and read the response."
      />
    </section>
  );
}
```

- [ ] **Step 5: Run the checks**

Run: `npm run typecheck && npm run lint && npm test`
Expected: all green (nav tests now pass). Then `git checkout -- tsconfig.tsbuildinfo next-env.d.ts`.

- [ ] **Step 6: Commit**

```bash
git add src/features/dashboard/nav.ts src/features/dashboard/NavIcon.tsx src/features/dashboard/nav.test.ts src/proxy.ts "src/app/(dashboard)/developers/page.tsx" src/features/developers/DevelopersPage.tsx
git commit -m "feat(developers): add the Developers route, nav item and permission gate"
```

---

### Task 2: `buildPreflightRequest`

**Files:**
- Create: `src/features/developers/buildPreflightRequest.ts`
- Test: `src/features/developers/buildPreflightRequest.test.ts`

**Interfaces:**
- Produces:
```ts
export type PreflightForm = {
  agentId: string; providerId: string; amountBaseUnits: string;
  asset: string; network: string; category: string;
};
export type PreflightBody = {
  agentId: string; idempotencyKey: string; amountBaseUnits: string;
  asset: string; network: string; providerId: string; category?: string;
};
export type PreflightFieldErrors = Partial<Record<keyof PreflightForm, string>>;
export type BuildResult = { ok: true; body: PreflightBody } | { ok: false; errors: PreflightFieldErrors };
export function buildPreflightRequest(form: PreflightForm, idempotencyKey: string): BuildResult;
```

- [ ] **Step 1: Write the failing test**

```ts
import assert from "node:assert/strict";
import test from "node:test";
import { buildPreflightRequest, type PreflightForm } from "./buildPreflightRequest";

const valid: PreflightForm = {
  agentId: "agt_1",
  providerId: "prov_weather",
  amountBaseUnits: "50000",
  asset: "USDC",
  network: "eip155:84532",
  category: "data",
};

test("a valid form becomes the request body with the given idempotency key", () => {
  const result = buildPreflightRequest(valid, "pf_abc");
  assert.deepEqual(result, {
    ok: true,
    body: {
      agentId: "agt_1",
      idempotencyKey: "pf_abc",
      amountBaseUnits: "50000",
      asset: "USDC",
      network: "eip155:84532",
      providerId: "prov_weather",
      category: "data",
    },
  });
});

test("fields are trimmed and an empty category is omitted", () => {
  const result = buildPreflightRequest(
    { ...valid, asset: " USDC ", network: " eip155:84532 ", amountBaseUnits: " 50000 ", category: "   " },
    "pf_abc",
  );
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.body.asset, "USDC");
    assert.equal(result.body.network, "eip155:84532");
    assert.equal(result.body.amountBaseUnits, "50000");
    assert.equal("category" in result.body, false);
  }
});

test("each missing required field is reported by name", () => {
  const result = buildPreflightRequest(
    { agentId: "", providerId: "", amountBaseUnits: "", asset: "", network: "", category: "" },
    "pf_abc",
  );
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.deepEqual(Object.keys(result.errors).sort(), ["agentId", "amountBaseUnits", "asset", "network", "providerId"]);
  }
});

test("the amount must be a positive whole number with no leading zeros", () => {
  for (const bad of ["0", "-5", "1.5", "007", "abc", "1e5", "12 000"]) {
    const result = buildPreflightRequest({ ...valid, amountBaseUnits: bad }, "pf_abc");
    assert.equal(result.ok, false, `expected ${JSON.stringify(bad)} to be rejected`);
    if (!result.ok) assert.deepEqual(Object.keys(result.errors), ["amountBaseUnits"]);
  }
  const big = buildPreflightRequest({ ...valid, amountBaseUnits: "123456789012345678901234567890" }, "pf_abc");
  assert.equal(big.ok, true);
});

test("a blank idempotency key is refused so a request is never sent without one", () => {
  const result = buildPreflightRequest(valid, "");
  assert.equal(result.ok, false);
});
```

- [ ] **Step 2: Run it and see it fail**

Run: `npx tsx --test src/features/developers/buildPreflightRequest.test.ts`
Expected: FAIL, cannot find module.

- [ ] **Step 3: Implement**

```ts
export type PreflightForm = {
  agentId: string;
  providerId: string;
  amountBaseUnits: string;
  asset: string;
  network: string;
  category: string;
};

export type PreflightBody = {
  agentId: string;
  idempotencyKey: string;
  amountBaseUnits: string;
  asset: string;
  network: string;
  providerId: string;
  category?: string;
};

export type PreflightFieldErrors = Partial<Record<keyof PreflightForm, string>>;

export type BuildResult =
  | { ok: true; body: PreflightBody }
  | { ok: false; errors: PreflightFieldErrors };

/**
 * Turns the console form into the POST /v1/preflight body. Format checks only (the backend owns
 * every financial rule). A blank idempotency key is refused here so a request is never sent
 * without one.
 */
export function buildPreflightRequest(form: PreflightForm, idempotencyKey: string): BuildResult {
  const errors: PreflightFieldErrors = {};
  const agentId = form.agentId.trim();
  const providerId = form.providerId.trim();
  const amountBaseUnits = form.amountBaseUnits.trim();
  const asset = form.asset.trim();
  const network = form.network.trim();
  const category = form.category.trim();

  if (!agentId) errors.agentId = "Choose an agent.";
  if (!providerId) errors.providerId = "Choose a provider.";
  if (!/^[1-9]\d*$/.test(amountBaseUnits)) {
    errors.amountBaseUnits = "Enter a whole number of base units greater than zero, with no leading zeros. For example 50000.";
  }
  if (!asset) errors.asset = "Enter an asset, for example USDC.";
  if (!network) errors.network = "Enter a network, for example eip155:84532.";

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  if (!idempotencyKey.trim()) {
    return { ok: false, errors: { agentId: "The request key is not ready yet. Try again in a moment." } };
  }

  return {
    ok: true,
    body: {
      agentId,
      idempotencyKey,
      amountBaseUnits,
      asset,
      network,
      providerId,
      ...(category ? { category } : {}),
    },
  };
}
```

- [ ] **Step 4: Run it and see it pass**

Run: `npx tsx --test src/features/developers/buildPreflightRequest.test.ts`
Expected: 5 pass.

- [ ] **Step 5: Run the checks and commit**

Run: `npm run typecheck && npm run lint && npm test`, then `git checkout -- tsconfig.tsbuildinfo next-env.d.ts`.
```bash
git add src/features/developers/buildPreflightRequest.ts src/features/developers/buildPreflightRequest.test.ts
git commit -m "feat(developers): validate the preflight console form and build the request body"
```

---

### Task 3: Request snippets

**Files:**
- Create: `src/features/developers/snippets.ts`
- Test: `src/features/developers/snippets.test.ts`

**Interfaces:**
- Consumes: `PreflightBody` from `./buildPreflightRequest`.
- Produces:
```ts
export function sampleBody(agentId: string): PreflightBody; // placeholder key, sample amounts
export function curlSnippet(body: PreflightBody, workspaceId: string): string;
export function fetchSnippet(body: PreflightBody, workspaceId: string): string;
```

- [ ] **Step 1: Write the failing test**

```ts
import assert from "node:assert/strict";
import test from "node:test";
import { curlSnippet, fetchSnippet, sampleBody } from "./snippets";

const body = sampleBody("agt_123");

test("sampleBody uses the agent id and a placeholder key, never a real-looking secret", () => {
  assert.equal(body.agentId, "agt_123");
  assert.equal(body.idempotencyKey, "pf_REPLACE_WITH_A_UNIQUE_ID");
  assert.match(body.amountBaseUnits, /^[1-9]\d*$/);
});

test("curl snippet targets /v1/preflight with the workspace header and the JSON body", () => {
  const text = curlSnippet(body, "ws_demo");
  assert.match(text, /curl -X POST "\$AEGORA_API_URL\/v1\/preflight"/);
  assert.match(text, /-H "x-workspace-id: ws_demo"/);
  assert.match(text, /-H "content-type: application\/json"/);
  assert.ok(text.includes(JSON.stringify(body, null, 2)));
  assert.ok(text.includes("agt_123"));
});

test("curl snippet escapes single quotes so the shell command cannot be broken out of", () => {
  const nasty = { ...body, category: "it's'; rm -rf / #" };
  const text = curlSnippet(nasty, "ws_demo");
  assert.ok(text.includes("it'\\''s'\\''; rm -rf / #"));
  assert.ok(!text.includes("it's'; rm"));
});

test("fetch snippet posts the same body to /v1/preflight", () => {
  const text = fetchSnippet(body, "ws_demo");
  assert.match(text, /fetch\(`\$\{process\.env\.AEGORA_API_URL\}\/v1\/preflight`/);
  assert.match(text, /"x-workspace-id": "ws_demo"/);
  assert.ok(text.includes(JSON.stringify(body, null, 2)));
});
```

- [ ] **Step 2: Run it and see it fail**

Run: `npx tsx --test src/features/developers/snippets.test.ts`
Expected: FAIL, cannot find module.

- [ ] **Step 3: Implement**

```ts
import type { PreflightBody } from "./buildPreflightRequest";

/** An example request for the quickstart. The key is a placeholder so no unique id renders on the server. */
export function sampleBody(agentId: string): PreflightBody {
  return {
    agentId,
    idempotencyKey: "pf_REPLACE_WITH_A_UNIQUE_ID",
    amountBaseUnits: "50000",
    asset: "USDC",
    network: "eip155:84532",
    providerId: "YOUR_PROVIDER_ID",
    category: "data",
  };
}

/** Wraps a value in single quotes for a POSIX shell, escaping embedded single quotes. */
function shellQuote(value: string): string {
  return `'${value.replace(/'/g, `'\\''`)}'`;
}

export function curlSnippet(body: PreflightBody, workspaceId: string): string {
  return [
    `curl -X POST "$AEGORA_API_URL/v1/preflight" \\`,
    `  -H "content-type: application/json" \\`,
    `  -H "x-workspace-id: ${workspaceId}" \\`,
    `  -d ${shellQuote(JSON.stringify(body, null, 2))}`,
  ].join("\n");
}

export function fetchSnippet(body: PreflightBody, workspaceId: string): string {
  return [
    "const response = await fetch(`${process.env.AEGORA_API_URL}/v1/preflight`, {",
    '  method: "POST",',
    "  headers: {",
    '    "content-type": "application/json",',
    `    "x-workspace-id": "${workspaceId}",`,
    "  },",
    `  body: JSON.stringify(${JSON.stringify(body, null, 2)}),`,
    "});",
    "const decision = await response.json();",
  ].join("\n");
}
```

- [ ] **Step 4: Run it and see it pass**

Run: `npx tsx --test src/features/developers/snippets.test.ts`
Expected: 4 pass. (If the single-quote escaping assertion fails, fix `shellQuote`, not the test: the correct POSIX escape of `'` inside single quotes is `'\''`.)

- [ ] **Step 5: Run the checks and commit**

Run: `npm run typecheck && npm run lint && npm test`, then `git checkout -- tsconfig.tsbuildinfo next-env.d.ts`.
```bash
git add src/features/developers/snippets.ts src/features/developers/snippets.test.ts
git commit -m "feat(developers): build copyable curl and fetch snippets for a preflight request"
```

---

### Task 4: Reason-code table, locked sections, and mounting them

**Files:**
- Create: `src/features/developers/reasonCodeTable.ts`, `reasonCodeTable.test.ts`, `ReasonCodesSection.tsx`, `LockedSection.tsx`
- Modify: `src/features/developers/DevelopersPage.tsx`

**Interfaces:**
- Consumes: `REASON_COPY`, `DECISION_META`, `type ReasonCode`, `type Decision` from `@/lib/domain/decision`.
- Produces:
```ts
export const REASON_FIX: Record<ReasonCode, string>;
export type ReasonRow = { code: ReasonCode; meaning: string; fix: string };
export function buildReasonRows(): ReasonRow[];
export function filterReasonRows(rows: readonly ReasonRow[], query: string): ReasonRow[];
```

- [ ] **Step 1: Write the failing test**

```ts
import assert from "node:assert/strict";
import test from "node:test";
import { REASON_COPY } from "@/lib/domain/decision";
import { buildReasonRows, filterReasonRows, REASON_FIX } from "./reasonCodeTable";

const rows = buildReasonRows();

test("every reason code has a meaning and a non-empty fix", () => {
  for (const code of Object.keys(REASON_COPY)) {
    const row = rows.find((r) => r.code === code);
    assert.ok(row, `missing row for ${code}`);
    assert.ok(row.meaning.length > 0, `empty meaning for ${code}`);
    assert.ok(row.fix.trim().length > 0, `empty fix for ${code}`);
  }
  assert.equal(rows.length, Object.keys(REASON_FIX).length);
});

test("an empty or blank query returns every row", () => {
  assert.equal(filterReasonRows(rows, "").length, rows.length);
  assert.equal(filterReasonRows(rows, "   ").length, rows.length);
});

test("search matches the code, case-insensitively, with spaces standing in for underscores", () => {
  const byCode = filterReasonRows(rows, "approval required");
  assert.ok(byCode.some((r) => r.code === "APPROVAL_REQUIRED"));
  assert.ok(filterReasonRows(rows, "approval_required").some((r) => r.code === "APPROVAL_REQUIRED"));
  assert.ok(filterReasonRows(rows, "APPROVAL").length >= 1);
});

test("search matches the meaning and the fix text", () => {
  assert.ok(filterReasonRows(rows, "daily budget").some((r) => r.code === "DAILY_BUDGET_EXCEEDED"));
  assert.ok(filterReasonRows(rows, "idempotency key").some((r) => r.code === "DUPLICATE_REQUEST"));
});

test("no match returns an empty list", () => {
  assert.deepEqual(filterReasonRows(rows, "zzzz-not-a-code"), []);
});
```

- [ ] **Step 2: Run it and see it fail**

Run: `npx tsx --test src/features/developers/reasonCodeTable.test.ts`
Expected: FAIL, cannot find module.

- [ ] **Step 3: Implement `reasonCodeTable.ts`**

```ts
import { REASON_COPY, type ReasonCode } from "@/lib/domain/decision";

/**
 * What a developer should do about each backend reason code. The record type makes a new code fail
 * typecheck until it has copy. Meanings live in REASON_COPY; this is the "how to fix it" column.
 */
export const REASON_FIX: Record<ReasonCode, string> = {
  AGENT_INACTIVE: "Resume the agent in Agents, or send the request from another agent.",
  POLICY_EXPIRED: "Publish a new policy version for this agent in Spending rules.",
  ASSET_NOT_ALLOWED: "Use an asset the policy allows, or add this asset to the policy.",
  NETWORK_NOT_ALLOWED: "Use an allowed network, or add this network to the policy.",
  CATEGORY_NOT_ALLOWED: "Use an allowed category, or add this category to the policy.",
  PROVIDER_BLOCKED: "Pick another provider, or allow this one in the service catalog.",
  PROVIDER_NOT_VERIFIED: "Use a verified provider, or relax the verification rule in the policy.",
  PER_TX_LIMIT_EXCEEDED: "Lower the amount, or raise the per-payment maximum in the policy.",
  DAILY_BUDGET_EXCEEDED: "Wait for the daily window to reset, or raise the daily budget in the policy.",
  MONTHLY_BUDGET_EXCEEDED: "Wait for the monthly window to reset, or raise the monthly budget in the policy.",
  VELOCITY_LIMIT_EXCEEDED: "Space requests out, or raise the request-rate limit in the policy.",
  DUPLICATE_REQUEST: "Reuse the original result for this idempotency key. Send a new key only for a genuinely new payment.",
  REPEATED_FAILURES: "Fix the settlement failures, then retry once the failure rate has cooled down.",
  INCIDENT_ACTIVE: "An owner or admin must clear the incident (the red bar at the top of the console).",
  APPROVAL_REQUIRED: "Wait for a reviewer to decide in Approvals. Do not retry with a new key.",
  ALLOW_WITHIN_POLICY: "Nothing to fix. Proceed with the payment.",
};

export type ReasonRow = { code: ReasonCode; meaning: string; fix: string };

export function buildReasonRows(): ReasonRow[] {
  return (Object.keys(REASON_FIX) as ReasonCode[]).map((code) => ({
    code,
    meaning: REASON_COPY[code],
    fix: REASON_FIX[code],
  }));
}

/** Case-insensitive match on code (spaces count as underscores), meaning and fix. A blank query keeps every row. */
export function filterReasonRows(rows: readonly ReasonRow[], query: string): ReasonRow[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...rows];
  const asCode = q.replace(/\s+/g, "_");
  return rows.filter(
    (row) =>
      row.code.toLowerCase().includes(asCode) ||
      row.meaning.toLowerCase().includes(q) ||
      row.fix.toLowerCase().includes(q),
  );
}
```

- [ ] **Step 4: Run it and see it pass**

Run: `npx tsx --test src/features/developers/reasonCodeTable.test.ts`
Expected: 5 pass.

- [ ] **Step 5: Create the two UI sections**

Read `src/components/ui/Card.tsx` (`SectionHeading` takes `title`, `hint`, `action`), `SearchBox.tsx` and `EmptyState.tsx` before writing, and match their real props.

`ReasonCodesSection.tsx`:
```tsx
"use client";

import { useMemo, useState } from "react";
import { EmptyState, SearchBox, SectionHeading, StatusBadge } from "@/components/ui";
import { DECISION_META, type Decision } from "@/lib/domain/decision";
import { buildReasonRows, filterReasonRows } from "./reasonCodeTable";

const DECISIONS: Decision[] = ["ALLOW", "REVIEW", "BLOCK"];

export function ReasonCodesSection() {
  const [query, setQuery] = useState("");
  const rows = useMemo(() => buildReasonRows(), []);
  const visible = useMemo(() => filterReasonRows(rows, query), [rows, query]);

  return (
    <section aria-label="Decisions and reason codes" className="space-y-4">
      <SectionHeading title="Decisions and reason codes" hint="What every response means and what to do about it." />
      <ul className="grid gap-2 sm:grid-cols-3">
        {DECISIONS.map((decision) => (
          <li key={decision} className="glass-thin rounded-xl p-3 text-sm">
            <StatusBadge tone={DECISION_META[decision].tone}>{DECISION_META[decision].label}</StatusBadge>
            <p className="mt-2 text-brand-muted">{DECISION_META[decision].summary}</p>
          </li>
        ))}
      </ul>
      <SearchBox label="Search reason codes" value={query} onChange={setQuery} placeholder="Search a code, meaning or fix" />
      {visible.length === 0 ? (
        <EmptyState title="No reason code matches" description="Clear the search to see all of them." />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-ink/10 bg-white">
          <table className="w-full min-w-[40rem] text-left text-sm">
            <thead className="bg-brand-ice/60 text-xs text-brand-muted">
              <tr>
                <th scope="col" className="px-4 py-2 font-semibold">Code</th>
                <th scope="col" className="px-4 py-2 font-semibold">Meaning</th>
                <th scope="col" className="px-4 py-2 font-semibold">What to do</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/5">
              {visible.map((row) => (
                <tr key={row.code}>
                  <td className="px-4 py-3 align-top"><code className="font-mono text-xs text-brand-indigo">{row.code}</code></td>
                  <td className="px-4 py-3 align-top">{row.meaning}</td>
                  <td className="px-4 py-3 align-top">{row.fix}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
```
`LockedSection.tsx`:
```tsx
import type { ReactNode } from "react";
import { Card, StatusBadge } from "@/components/ui";

/** A feature the backend does not offer yet. No inputs, no fake data: it says so plainly. */
export function LockedSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card tone="muted">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="font-display text-base font-semibold">{title}</h3>
        <StatusBadge tone="neutral">Not available yet</StatusBadge>
      </div>
      <p className="mt-2 text-sm leading-relaxed text-brand-muted">{children}</p>
    </Card>
  );
}
```

- [ ] **Step 6: Mount them in `DevelopersPage.tsx`**

After the `PageHeader`, add (and import both components plus `SectionHeading` if used):
```tsx
      <ReasonCodesSection />
      <section aria-label="API keys and webhooks" className="space-y-4">
        <SectionHeading title="API keys and webhooks" hint="Coming with backend support." />
        <div className="grid gap-3 sm:grid-cols-2">
          <LockedSection title="API keys">
            The backend does not issue API keys yet. Until it does, requests use your signed-in workspace session and the workspace id header shown in the quickstart. Nothing here creates or stores a key.
          </LockedSection>
          <LockedSection title="Webhooks">
            The backend does not send webhooks yet. For now, check Approvals and Payments in the console, or poll the audit timeline for a payment.
          </LockedSection>
        </div>
      </section>
```
(The sections added in Task 5 are inserted above the reason codes: Quickstart, then Console, then Reason codes, then locked cards.)

- [ ] **Step 7: Run the checks and commit**

Run: `npm run typecheck && npm run lint && npm test`, then `git checkout -- tsconfig.tsbuildinfo next-env.d.ts`.
```bash
git add src/features/developers/reasonCodeTable.ts src/features/developers/reasonCodeTable.test.ts src/features/developers/ReasonCodesSection.tsx src/features/developers/LockedSection.tsx src/features/developers/DevelopersPage.tsx
git commit -m "feat(developers): add the searchable reason-code table and the locked keys and webhooks cards"
```

---

### Task 5: Quickstart, preflight console, and data loading

**Files:**
- Create: `src/features/developers/QuickstartSection.tsx`, `src/features/developers/PreflightConsole.tsx`
- Modify: `src/features/developers/DevelopersPage.tsx`

**Interfaces:**
- Consumes: `ApiClient` (`isConfigured()`, `listAgents()`, `listProviders()`, `preflight(input)`), `describeApiError(error, { mode, subject }): ApiFailure` (`{ tone, text, retryable }`) from `@/lib/api/describeApiError`, `describePreflightError(error)` from `@/features/preflight/describePreflightError`, `buildPreflightRequest`, `PreflightForm`, `PreflightBody` (Task 2), `curlSnippet`, `fetchSnippet`, `sampleBody` (Task 3), `REASON_COPY`, `DecisionBadge`, `Field`, `SelectField`, `Button`, `Notice`, `Card`, `SectionHeading`, `EmptyState` from `@/components/ui`; types `ApiAgent`, `ApiProvider`, `ApiPreflightResult` from `@/lib/api/types`.
- Produces: `<QuickstartSection agentId workspaceId agents loading failure onAgentChange live />` and `<PreflightConsole api live agents providers agentId onAgentChange />`. (Define these prop types exactly as the components below declare them.)

- [ ] **Step 1: Data loading in `DevelopersPage.tsx`**

Replace the shell body so it loads agents and providers once in live mode and holds the selected agent id:
```tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import { Notice, PageHeader, PermissionDenied, SectionHeading, Button } from "@/components/ui";
import { ApiClient } from "@/lib/api/client";
import { describeApiError, type ApiFailure } from "@/lib/api/describeApiError";
import type { ApiAgent, ApiProvider } from "@/lib/api/types";
import { can, WorkspacePermissions } from "@/lib/auth/permissions";
import type { SessionRole } from "@/lib/auth/types";
import { LockedSection } from "./LockedSection";
import { PreflightConsole } from "./PreflightConsole";
import { QuickstartSection } from "./QuickstartSection";
import { ReasonCodesSection } from "./ReasonCodesSection";

type Loaded<T> =
  | { status: "loading" }
  | { status: "ready"; items: T[] }
  | { status: "failed"; failure: ApiFailure };

export function DevelopersPage({ workspaceId, role }: { workspaceId: string; role: SessionRole }) {
  const api = useMemo(() => new ApiClient({ workspaceId }), [workspaceId]);
  const live = api.isConfigured();
  const allowed = can(role, WorkspacePermissions.PREFLIGHT_RUN);

  const [agents, setAgents] = useState<Loaded<ApiAgent>>(live ? { status: "loading" } : { status: "ready", items: [] });
  const [providers, setProviders] = useState<Loaded<ApiProvider>>(live ? { status: "loading" } : { status: "ready", items: [] });
  const [agentId, setAgentId] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!live || !allowed) return;
    let cancelled = false;
    setAgents({ status: "loading" });
    setProviders({ status: "loading" });
    (async () => {
      const [a, p] = await Promise.allSettled([api.listAgents(), api.listProviders()]);
      if (cancelled) return;
      setAgents(
        a.status === "fulfilled"
          ? { status: "ready", items: a.value }
          : { status: "failed", failure: describeApiError(a.reason, { mode: "loading", subject: "agents" }) },
      );
      setProviders(
        p.status === "fulfilled"
          ? { status: "ready", items: p.value }
          : { status: "failed", failure: describeApiError(p.reason, { mode: "loading", subject: "providers" }) },
      );
    })();
    return () => {
      cancelled = true;
    };
  }, [api, live, allowed, reloadKey]);

  if (!allowed) {
    return (
      <PermissionDenied title="Developers is not available to your role">
        Sending test requests needs the developer, admin or owner role.
      </PermissionDenied>
    );
  }

  const failures = [agents, providers].flatMap((l) => (l.status === "failed" ? [l.failure] : []));

  return (
    <section className="space-y-8">
      <PageHeader
        title="Developers"
        description="Everything you need to connect an agent: a quickstart, a real preflight console, and every decision and reason code explained."
        next="Pick an agent, send a preflight, and read the response."
      />
      {failures.length > 0 ? (
        <Notice tone={failures[0].tone}>
          <p>{failures.map((f) => f.text).join(" ")}</p>
          {failures.some((f) => f.retryable) ? (
            <Button variant="secondary" onClick={() => setReloadKey((n) => n + 1)}>
              Retry
            </Button>
          ) : null}
        </Notice>
      ) : null}
      <QuickstartSection
        live={live}
        workspaceId={workspaceId}
        agentId={agentId}
        agents={agents}
        onAgentChange={setAgentId}
      />
      <PreflightConsole
        api={api}
        live={live}
        agents={agents}
        providers={providers}
        agentId={agentId}
        onAgentChange={setAgentId}
      />
      <ReasonCodesSection />
      <section aria-label="API keys and webhooks" className="space-y-4">
        <SectionHeading title="API keys and webhooks" hint="Coming with backend support." />
        <div className="grid gap-3 sm:grid-cols-2">
          <LockedSection title="API keys">
            The backend does not issue API keys yet. Until it does, requests use your signed-in workspace session and the workspace id header shown in the quickstart. Nothing here creates or stores a key.
          </LockedSection>
          <LockedSection title="Webhooks">
            The backend does not send webhooks yet. For now, check Approvals and Payments in the console, or poll the audit timeline for a payment.
          </LockedSection>
        </div>
      </section>
    </section>
  );
}
```
Export the `Loaded` type from `DevelopersPage.tsx`? No: define it in a new `src/features/developers/loaded.ts` (`export type Loaded<T> = ...`) and import it in all three files so the sections can type their props without a circular import.

- [ ] **Step 2: Create `QuickstartSection.tsx`**

Props: `{ live: boolean; workspaceId: string; agentId: string; agents: Loaded<ApiAgent>; onAgentChange: (id: string) => void }`. Behavior:
- `SectionHeading title="Quickstart"`.
- Step 1 "Choose an agent": if `agents.status === "loading"` show "Loading agents…" (`role="status"`); if failed show nothing extra (the page-level Notice already explains); if ready and `items.length === 0` show an `EmptyState`-style line "No agents yet." with a `ButtonLink` to `/agents` ("Create an agent"); otherwise a `SelectField label="Agent"` of `items` (option label `name (id)`), value `agentId`, plus an empty first option "Choose an agent". In demo mode (`!live`) show "Connect the API to list your agents. The snippet below uses a placeholder id."
- Step 2 "Send a preflight": `const body = sampleBody(agentId || "YOUR_AGENT_ID")`; show `curlSnippet(body, workspaceId)` and `fetchSnippet(body, workspaceId)` each in a `<pre><code>` block (`overflow-x-auto`, `text-xs`, `font-mono`) with a "Copy" `Button` (`variant="secondary"`) that calls `navigator.clipboard.writeText` inside try/catch and shows "Copied" / "Could not copy" for 2 seconds via local state (guard `navigator.clipboard` being undefined). Under the blocks: "Authentication: until API keys exist, requests use your workspace session and the `x-workspace-id` header. Set `AEGORA_API_URL` to your Aegora API."
- Step 3 "Handle the decision": a list of the three decisions in words: ALLOW "proceed with the payment", REVIEW "wait: a person decides in Approvals; do not retry with a new key", BLOCK "stop; read the reason codes below".
Use only existing primitives. No hooks may render random or time-based values.

- [ ] **Step 3: Create `PreflightConsole.tsx`**

Props: `{ api: ApiClient; live: boolean; agents: Loaded<ApiAgent>; providers: Loaded<ApiProvider>; agentId: string; onAgentChange: (id: string) => void }`. Behavior (write it fully; these are the requirements):
- `SectionHeading title="Preflight console"`.
- If `!live`: render a `Notice tone="info"`: "Demo mode. Connect the Aegora API to send real requests. No simulated responses are shown." and render no form.
- Live: a `Notice tone="warning"` banner always visible above the form: "Send creates a real payment request in this workspace. A REVIEW result appears in Approvals."
- Form state `useState<PreflightForm>` with defaults `{ agentId: <prop agentId>, providerId: "", amountBaseUnits: "50000", asset: "USDC", network: "eip155:84532", category: "data" }`; keep the form's `agentId` in sync with the page's `agentId` (the select calls `onAgentChange`, and the form reads `agentId` from props).
- Selects: agent (from `agents.items`, label `name (id)`, only `status === "ACTIVE"` agents selectable; others listed disabled with "(paused)" or "(revoked)"), provider (from `providers.items`, label `name`, only `status === "ACTIVE"`). Inputs: `Field` for amount (hint "Base units: 50000 = 0.05 USDC at 6 decimals"), asset, network, category (optional). Show per-field errors from `buildPreflightRequest`.
- If `providers.status === "ready"` and there are none, show "No providers yet. Add one in the service catalog." and disable Send. If a list failed to load, disable Send and rely on the page notice; never say "none".
- Idempotency key: `const [key, setKey] = useState("")`; `useEffect(() => { setKey(`pf_${crypto.randomUUID()}`); }, [])`; show it read-only in a `Field` with a "New key" `Button variant="secondary"` that regenerates. Send is disabled while `key === ""`.
- Send handler: use a `useRef(false)` in-flight guard plus a `sending` state; `buildPreflightRequest(form, key)`; if not ok, set field errors and return; else set result to `{ status: "sending", request: body }`, call `api.preflight(body)`, then set `{ status: "done", request: body, response }` or on error `{ status: "failed", request: body, message: describePreflightError(error) }`. Always clear the guard in `finally`, and regenerate the key after a settled send (success or failure) so the next send is a new payment.
- Result panel (two-column on wide screens, stacked on narrow): left "Request" `<pre>` of `JSON.stringify(request, null, 2)`; right "Response" `<pre>` of `JSON.stringify(response, null, 2)` when done, "Sending…" (`role="status"`) while sending, or when failed: a `Notice tone="danger"` with the message and the text "No response was received." Under a done response: `DecisionBadge`, the reason codes in words (`REASON_COPY[code] ?? code` for each), and links: "Decide in Approvals" (`/approvals`) when `response.approvalId` is set, and "See Payments" (`/transactions`).
- Both `<pre>` blocks scroll horizontally on overflow (`overflow-x-auto`) and wrap nothing, so long hashes never widen the page.

- [ ] **Step 4: Run the checks**

Run: `npm run typecheck && npm run lint && npm test`
Expected: all green. If a primitive's props differ from what is written here (`SectionHeading`, `Notice`, `SelectField`, `Field`, `Button`, `ButtonLink`, `DecisionBadge`), read its source and adapt; do not change the primitive. Then `git checkout -- tsconfig.tsbuildinfo next-env.d.ts`.

- [ ] **Step 5: Commit**

```bash
git add src/features/developers/loaded.ts src/features/developers/QuickstartSection.tsx src/features/developers/PreflightConsole.tsx src/features/developers/DevelopersPage.tsx
git commit -m "feat(developers): add the quickstart and the preflight console with raw request and response"
```

---

### Task 6: Browser verification and report

**Files:** none changed unless a bug is found (report bugs; do not fix source in this task).

- [ ] **Step 1: Start the app**

Use an existing dev server on port 3000 if one is running (do not stop it); otherwise run `npm run dev` in the background and stop it when done. The backend may be unavailable (it needs Docker); use demo mode then (override `NEXT_PUBLIC_API_BASE_URL` for a process you start only; never edit or print `.env` files or credentials). Use the claude-in-chrome tools (load with ToolSearch first; `tabs_context_mcp` first; create your own tab). Never trigger alert/confirm dialogs. Sign in via the app's demo login flow.

- [ ] **Step 2: Verify and record PASS / FAIL / NOT VERIFIED with one line of evidence each**

1. Owner and Developer see a "Developers" nav item; Reviewer does not (use the demo role switcher).
2. A Reviewer opening `/developers` directly sees the permission-denied panel.
3. Signed out, `/developers` redirects to `/login` (curl the route without a cookie: expect a 307).
4. Quickstart shows the placeholder agent id and both snippets; Copy shows "Copied".
5. Demo mode: the console shows the demo notice and no form and no JSON.
6. The reason-code table lists all 16 codes; searching `approval required` leaves APPROVAL_REQUIRED; a nonsense query shows "No reason code matches".
7. API keys and Webhooks cards say "Not available yet" and contain no inputs or key-like values.
8. No hydration warning in the console on a hard reload of `/developers` (read console messages with a pattern such as `hydrat`).
9. At 390px wide (emulated iframe if the window cannot be resized) the page has no horizontal overflow from the snippets or the table.
10. LIVE ONLY, if the backend is up: the banner shows; sending a valid request shows request and response JSON side by side and a decision badge; a REVIEW result shows "Decide in Approvals"; an invalid amount (`1.5`) shows the field error and sends nothing; stopping or blocking the request shows the error notice and "No response was received". If the backend is down mark NOT VERIFIED.

- [ ] **Step 3: Full checks**

Run: `npm run typecheck && npm run lint && npm test && npm run build` (if `build` runs out of memory, note it as NOT VERIFIED; do not retry in a loop), then `git checkout -- tsconfig.tsbuildinfo next-env.d.ts`. Stop any dev server you started.

- [ ] **Step 4: Report**

Report the checklist and any bug found (file:line, repro, what you saw). Do not push or open a PR; the controller asks the user first.
