# Role-derived navigation and emergency stop — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Derive the console navigation and the Settings roles table from the permission matrix, and ship a working emergency stop (workspace-wide "Stop all payments" and per-agent "Freeze") on the existing risk-incident API.

**Architecture:** `src/lib/auth/permissions.ts` stays the single source of truth; nav visibility and the Settings roles table are pure functions of it. Incidents get a typed client, a pure rules/actions module (all business-facing logic, unit-tested), a tiny `useSyncExternalStore` store shared by the header control, the incident bar, agent detail and Home, and one native `<dialog>` used for every open/clear confirmation. In demo mode (no API configured) incidents live in the store only and say so.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript 5.9, Tailwind CSS v4, `node:test` via `tsx` (`npm test`). No new dependencies.

**Spec:** `docs/specs/2026-11-13-product-audit-and-ia-design.md` — §3 (navigation), §4.2 (Approvals copy), §4.3 (Freeze this agent), §4.10 (Who can do what), §5 (Emergency stop). This is the first slice of follow-up project 2 (§9). The Payments drawer, Audit on incidents, Developers page and Register a service are separate plans.

## Global Constraints

- Read the relevant guide in `node_modules/next/dist/docs/` before writing Next-specific code (AGENTS.md).
- UI permission checks are UX only; the backend is authoritative. Never imply a client check enforces anything.
- Do not recreate backend financial rules in the browser. Consequence copy describes effects; it never computes decisions.
- Every data-driven view covers: loading, empty, success, validation failure, permission denied, dependency failure.
- Copy must match what exists. No claim the code or API cannot back.
- Colours via existing tokens only (`bg-bad-soft`, `text-bad-ink`, `--danger-solid`, etc.); no new hex values except the dialog backdrop noted in Task 7.
- Reason (incident summary): trimmed length 3–280 characters (`OpenIncidentDto` maxLength 280).
- Emergency stop is available to **owner and admin** only (spec §1).
- Timestamps shown with `formatUtc` from `src/lib/format.ts`, never raw ISO.
- Tests: `npm test` (node:test). Pure modules get unit tests; React components are verified by `npm run typecheck`, `npm run lint` and the manual checks in Task 10.

## Spec adjustments discovered while planning

| Spec says | API reality | This plan does |
| --- | --- | --- |
| §5 clearing requires a reason | `POST /v1/risk/incidents/{id}/clear` takes **no body** | Clear is confirm-only. Collecting a reason that is never stored would be dishonest. The opener's reason and `clearedBySubject`/`clearedAt` are recorded by the backend |
| §5 dialog says "Pending approvals stay pending" | Not verifiable from the API contract | Line dropped. Only "Payments already settled are not reversed" is stated |
| §4.10 remove glossary from Settings | Depends on glossary search in the command palette, which is not built yet | Glossary stays for now; removal moves to the console redesign plan |
| `incidents:write` permission | Backend does not define it yet (spec §8) | Added to the frontend matrix for owner and admin, marked as a UX-only mirror pending backend |

## File map

| File | Status | Responsibility |
| --- | --- | --- |
| `src/lib/auth/permissions.ts` | Modify | Add `INCIDENTS_WRITE`; export `permissionsFor(role)` |
| `src/lib/auth/roleCapabilities.ts` | Create | Plain-language copy per permission; `describeRole(role)` |
| `src/lib/auth/roleCapabilities.test.ts` | Create | Tests the table cannot drift from the matrix |
| `src/features/dashboard/nav.ts` | Modify | `permission` per item; `visibleNav(role)`; remove simulator and provider studio from nav; keep them protected |
| `src/features/dashboard/nav.test.ts` | Modify | Role visibility and proxy alignment tests |
| `src/features/dashboard/ConsoleNav.tsx` | Modify | Use `visibleNav(role)` |
| `src/features/dashboard/SettingsPage.tsx` | Modify | Render roles from `describeRole` |
| `src/lib/api/types.ts` | Modify | `ApiIncident` alias |
| `src/lib/api/client.ts` | Modify | `listIncidents`, `openIncident`, `clearIncident` |
| `src/lib/api/client.test.ts` | Modify | Request shape tests for the three methods |
| `src/features/incidents/types.ts` | Create | `Incident`, `IncidentScope` |
| `src/features/incidents/mapApiIncident.ts` | Create | API → UI mapping |
| `src/features/incidents/incidentRules.ts` | Create | Validation, selectors, consequence copy, upsert |
| `src/features/incidents/incidentRules.test.ts` | Create | |
| `src/features/incidents/incidentActions.ts` | Create | Open/clear logic for live and demo, error mapping |
| `src/features/incidents/incidentActions.test.ts` | Create | |
| `src/features/incidents/incidentsStore.ts` | Create | Shared client store + hooks |
| `src/features/incidents/IncidentDialog.tsx` | Create | The one confirmation dialog |
| `src/features/incidents/IncidentsSync.tsx` | Create | Loads incidents once per console session |
| `src/features/incidents/StopPaymentsControl.tsx` | Create | Header button |
| `src/features/incidents/IncidentBar.tsx` | Create | Page-wide stopped state + resume |
| `src/features/incidents/FreezeAgentControl.tsx` | Create | Agent detail freeze/unfreeze |
| `src/features/dashboard/ConsoleShell.tsx` | Modify | Mount sync, control and bar |
| `src/features/agents/AgentDetailPage.tsx` | Modify | Mount freeze control |
| `src/features/dashboard/OverviewPage.tsx` | Modify | Agent-scoped incidents in Needs attention |
| `src/features/approvals/ApprovalsPage.tsx` | Modify | Fix outdated settlement copy |

---

### Task 1: Permission matrix gains `incidents:write`; roles described from the matrix

**Files:**
- Modify: `src/lib/auth/permissions.ts`
- Create: `src/lib/auth/roleCapabilities.ts`
- Test: `src/lib/auth/roleCapabilities.test.ts`

**Interfaces:**
- Produces: `WorkspacePermissions.INCIDENTS_WRITE` (`"incidents:write"`); `permissionsFor(role: SessionRole): readonly WorkspacePermission[]`; `PERMISSION_COPY: Record<WorkspacePermission, string>`; `ROLE_ORDER: readonly SessionRole[]`; `describeRole(role: SessionRole): { role: SessionRole; label: string; abilities: string[] }`.

- [ ] **Step 1: Write the failing test**

Create `src/lib/auth/roleCapabilities.test.ts`:

```ts
import assert from "node:assert/strict";
import test from "node:test";
import { can, permissionsFor, WorkspacePermissions } from "./permissions";
import { describeRole, PERMISSION_COPY, ROLE_ORDER } from "./roleCapabilities";

test("only owner and admin may stop payments", () => {
  assert.equal(can("owner", WorkspacePermissions.INCIDENTS_WRITE), true);
  assert.equal(can("admin", WorkspacePermissions.INCIDENTS_WRITE), true);
  assert.equal(can("developer", WorkspacePermissions.INCIDENTS_WRITE), false);
  assert.equal(can("reviewer", WorkspacePermissions.INCIDENTS_WRITE), false);
});

test("every role's abilities come from its permissions, one line each", () => {
  for (const role of ROLE_ORDER) {
    const described = describeRole(role);
    assert.deepEqual(
      described.abilities,
      permissionsFor(role).map((permission) => PERMISSION_COPY[permission]),
    );
  }
});

test("roles are listed in a fixed order with their console labels", () => {
  assert.deepEqual(ROLE_ORDER, ["owner", "admin", "developer", "reviewer"]);
  assert.equal(describeRole("admin").label, "Finance admin");
});

test("the stop ability is described only for roles that have it", () => {
  const stop = PERMISSION_COPY[WorkspacePermissions.INCIDENTS_WRITE];
  assert.ok(describeRole("owner").abilities.includes(stop));
  assert.ok(!describeRole("reviewer").abilities.includes(stop));
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test`
Expected: FAIL — `roleCapabilities` module not found / `INCIDENTS_WRITE` undefined.

- [ ] **Step 3: Implement**

In `src/lib/auth/permissions.ts`, add the permission to the constant (after `PROVIDERS_WRITE`):

```ts
  PROVIDERS_WRITE: "providers:write",
  /**
   * Open or clear risk incidents (stop all payments, freeze an agent).
   * Frontend mirror only: the backend has not defined this permission yet (spec §8). UX only.
   */
  INCIDENTS_WRITE: "incidents:write",
} as const;
```

Append `WorkspacePermissions.INCIDENTS_WRITE,` as the last entry of both the `owner` and `admin` arrays in `ROLE_PERMISSIONS`. Then add below `can`:

```ts
export function permissionsFor(role: SessionRole): readonly WorkspacePermission[] {
  return ROLE_PERMISSIONS[role];
}
```

Create `src/lib/auth/roleCapabilities.ts`:

```ts
import { permissionsFor, type WorkspacePermission } from "./permissions";
import { ROLE_THEME } from "./role-theme";
import type { SessionRole } from "./types";

/** What each permission lets a person do, in plain words. Keyed by permission so a new one fails typecheck until described. */
export const PERMISSION_COPY: Record<WorkspacePermission, string> = {
  "agents:read": "See agents and their status",
  "agents:write": "Register and rename agents",
  "agents:lifecycle": "Pause, resume or revoke agents",
  "policies:read": "Read spending rules",
  "policies:write": "Publish new spending rule versions",
  "preflight:run": "Test payments against spending rules",
  "approvals:read": "See payments waiting for review",
  "approvals:decide": "Approve or reject held payments",
  "payments:read": "See payments and receipts",
  "payments:execute": "Settle allowed payments",
  "providers:read": "See providers and their services",
  "providers:write": "Register providers and services",
  "incidents:write": "Stop all payments or freeze an agent",
};

export const ROLE_ORDER: readonly SessionRole[] = ["owner", "admin", "developer", "reviewer"];

export function describeRole(role: SessionRole): { role: SessionRole; label: string; abilities: string[] } {
  return {
    role,
    label: ROLE_THEME[role].label,
    abilities: permissionsFor(role).map((permission) => PERMISSION_COPY[permission]),
  };
}
```

- [ ] **Step 4: Run tests**

Run: `npm test`
Expected: PASS, including the existing `permissions.test.ts`.

- [ ] **Step 5: Commit**

```bash
git add src/lib/auth/permissions.ts src/lib/auth/roleCapabilities.ts src/lib/auth/roleCapabilities.test.ts
git commit -m "feat(auth): add incidents:write and describe roles from the permission matrix"
```

---

### Task 2: Navigation derived from permissions

**Files:**
- Modify: `src/features/dashboard/nav.ts`
- Modify: `src/features/dashboard/ConsoleNav.tsx:7,10,32-40,97`
- Test: `src/features/dashboard/nav.test.ts`

**Interfaces:**
- Consumes: `can`, `WorkspacePermissions`, `WorkspacePermission` from Task 1.
- Produces: `NavItem` (now with optional `permission`), `visibleNav(role: SessionRole): NavItem[]`, `DASHBOARD_HREFS` (nav hrefs plus `/preflight` and `/provider`, still consumed by `src/proxy.ts`).

- [ ] **Step 1: Write the failing tests**

Replace `src/features/dashboard/nav.test.ts` with:

```ts
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { DASHBOARD_HREFS, DASHBOARD_NAV, visibleNav } from "./nav";

const hrefs = (role: Parameters<typeof visibleNav>[0]) => visibleNav(role).map((item) => item.href);

describe("DASHBOARD_NAV", () => {
  it("labels the /trust route 'Audit'", () => {
    assert.equal(DASHBOARD_NAV.find((item) => item.href === "/trust")?.label, "Audit");
  });

  it("no longer lists the simulator or provider studio", () => {
    assert.ok(!DASHBOARD_NAV.some((item) => item.href === "/preflight" || item.href === "/provider"));
  });
});

describe("visibleNav", () => {
  it("shows owner and admin every item", () => {
    assert.deepEqual(hrefs("owner"), DASHBOARD_NAV.map((item) => item.href));
    assert.deepEqual(hrefs("admin"), DASHBOARD_NAV.map((item) => item.href));
  });

  it("hides Approvals and Audit from developers", () => {
    assert.deepEqual(hrefs("developer"), ["/overview", "/agents", "/policies", "/services", "/transactions", "/settings"]);
  });

  it("shows reviewers the read-only set including Approvals and Audit", () => {
    assert.deepEqual(hrefs("reviewer"), [
      "/overview",
      "/agents",
      "/policies",
      "/approvals",
      "/services",
      "/transactions",
      "/trust",
      "/settings",
    ]);
  });
});

describe("route protection", () => {
  it("still protects routes that left the nav", () => {
    assert.ok(DASHBOARD_HREFS.includes("/preflight"));
    assert.ok(DASHBOARD_HREFS.includes("/provider"));
  });

  it("has a proxy matcher entry for every protected href", () => {
    // npm test runs from the repo root.
    const proxy = readFileSync(join(process.cwd(), "src", "proxy.ts"), "utf8");
    for (const href of DASHBOARD_HREFS) {
      assert.ok(proxy.includes(`"${href}/:path*"`), `proxy.ts matcher is missing ${href}`);
    }
  });
});
```

- [ ] **Step 2: Run to verify failure**

Run: `npm test`
Expected: FAIL — `visibleNav` is not exported; nav still lists `/preflight`.

- [ ] **Step 3: Implement `nav.ts`**

Replace `src/features/dashboard/nav.ts` with:

```ts
import { can, WorkspacePermissions, type WorkspacePermission } from "@/lib/auth/permissions";
import type { SessionRole } from "@/lib/auth/types";

export type NavIconName =
  | "overview"
  | "agents"
  | "policies"
  | "approvals"
  | "services"
  | "transactions"
  | "trust"
  | "provider"
  | "settings";

export type NavItem = {
  href: string;
  label: string;
  icon: NavIconName;
  /** Group heading in the sidebar. */
  group: "Control" | "Commerce" | "Workspace";
  /** Shown only to roles holding this permission. UX only; the API enforces access. */
  permission?: WorkspacePermission;
};

export const DASHBOARD_NAV: readonly NavItem[] = [
  { href: "/overview", label: "Overview", icon: "overview", group: "Control" },
  { href: "/agents", label: "Agents", icon: "agents", group: "Control", permission: WorkspacePermissions.AGENTS_READ },
  { href: "/policies", label: "Spending rules", icon: "policies", group: "Control", permission: WorkspacePermissions.POLICIES_READ },
  { href: "/approvals", label: "Approvals", icon: "approvals", group: "Control", permission: WorkspacePermissions.APPROVALS_READ },
  { href: "/services", label: "Service catalog", icon: "services", group: "Commerce", permission: WorkspacePermissions.PROVIDERS_READ },
  { href: "/transactions", label: "Payments", icon: "transactions", group: "Commerce", permission: WorkspacePermissions.PAYMENTS_READ },
  // Audit maps to approvals:read until the backend defines an audit permission (spec §8).
  { href: "/trust", label: "Audit", icon: "trust", group: "Commerce", permission: WorkspacePermissions.APPROVALS_READ },
  { href: "/settings", label: "Settings", icon: "settings", group: "Workspace" },
];

export function visibleNav(role: SessionRole): NavItem[] {
  return DASHBOARD_NAV.filter((item) => !item.permission || can(role, item.permission));
}

/** Routes kept out of the nav that still need a session: the full-page simulator (demos, landing link) and provider studio (reached from the catalog). */
const UNLISTED_PROTECTED_HREFS = ["/preflight", "/provider"] as const;

/** Protected dashboard path prefixes used at runtime by the proxy. Matcher literals in proxy.ts must stay aligned (nav.test.ts checks this). */
export const DASHBOARD_HREFS: readonly string[] = [
  ...DASHBOARD_NAV.map((item) => item.href),
  ...UNLISTED_PROTECTED_HREFS,
];
```

- [ ] **Step 4: Point `ConsoleNav` at `visibleNav`**

In `src/features/dashboard/ConsoleNav.tsx`:
- Delete line 7 (`import { can, WorkspacePermissions } from "@/lib/auth/permissions";`).
- Replace line 10 with `import { visibleNav, type NavItem } from "./nav";`
- Replace the `const items = DASHBOARD_NAV.filter(...)` block (lines 32–40) with `const items = visibleNav(role);`
- Delete line 97 (`type NavItem = (typeof DASHBOARD_NAV)[number];`); the imported type replaces it.

`CommandPalette.tsx` builds its page list from `DASHBOARD_NAV`, so the simulator and provider studio also leave the palette. That is intended: they are reached from the catalog and the landing link. Leave its keyword map entries in place; they are unused but harmless.

- [ ] **Step 5: Verify**

Run: `npm test && npm run typecheck && npm run lint`
Expected: all PASS, no reference to `DASHBOARD_NAV` remaining in `ConsoleNav.tsx`.

- [ ] **Step 6: Commit**

```bash
git add src/features/dashboard/nav.ts src/features/dashboard/nav.test.ts src/features/dashboard/ConsoleNav.tsx
git commit -m "feat(nav): derive console navigation from the permission matrix"
```

---

### Task 3: Settings "Who can do what" rendered from the matrix

**Files:**
- Modify: `src/features/dashboard/SettingsPage.tsx:1-13,59-72`

**Interfaces:**
- Consumes: `describeRole`, `ROLE_ORDER` from Task 1.

- [ ] **Step 1: Replace the hardcoded roles**

Delete the `ROLES` constant (lines 8–13) and add the import:

```ts
import { describeRole, ROLE_ORDER } from "@/lib/auth/roleCapabilities";
```

Replace the "Who can do what" block (lines 59–72) with:

```tsx
      <div className="space-y-3">
        <h2 className="font-display text-lg font-semibold tracking-tight">Who can do what</h2>
        <p className="text-sm text-brand-muted">
          Read from the same permission list the console uses. The backend makes the final decision.
        </p>
        <ul className="grid gap-2.5 sm:grid-cols-2">
          {ROLE_ORDER.map((role) => {
            const described = describeRole(role);
            const mine = role === session.role;
            return (
              <li key={role} className={`rounded-3xl p-4 ${mine ? "glass-strong" : "glass"}`}>
                <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                  {described.label}
                  {mine ? <StatusBadge tone="success">Your role</StatusBadge> : null}
                </p>
                <ul className="mt-2 list-disc space-y-0.5 pl-5 text-sm text-brand-muted">
                  {described.abilities.map((ability) => (
                    <li key={ability}>{ability}</li>
                  ))}
                </ul>
              </li>
            );
          })}
        </ul>
      </div>
```

Surface classes stay as they are; the console redesign plan restyles them.

- [ ] **Step 2: Verify**

Run: `npm run typecheck && npm run lint`
Expected: PASS. Manually: `/settings` as Developer shows "Your role" on Developer with seven abilities and no "Stop all payments".

- [ ] **Step 3: Commit**

```bash
git add src/features/dashboard/SettingsPage.tsx
git commit -m "feat(settings): render roles and abilities from the permission matrix"
```

---

### Task 4: Incident API client and mapping

**Files:**
- Modify: `src/lib/api/types.ts`
- Modify: `src/lib/api/client.ts` (imports; new methods after `getAuditTimeline`)
- Create: `src/features/incidents/types.ts`
- Create: `src/features/incidents/mapApiIncident.ts`
- Test: `src/lib/api/client.test.ts`, `src/features/incidents/incidentRules.test.ts` (mapping test lives here, see Task 5 Step 1)

**Interfaces:**
- Produces: `ApiIncident`; `ApiClient.listIncidents(): Promise<ApiIncident[]>`; `ApiClient.openIncident(input: { summary: string; agentId?: string }): Promise<ApiIncident>`; `ApiClient.clearIncident(id: string): Promise<ApiIncident>`; `Incident`; `IncidentScope`; `mapApiIncident(row: ApiIncident): Incident`.

- [ ] **Step 1: Write the failing client tests**

Append to `src/lib/api/client.test.ts`:

```ts
function captureFetch(responseBody: unknown, status = 200) {
  const calls: { url: string; method: string; body: unknown }[] = [];
  globalThis.fetch = (async (url: unknown, init?: RequestInit) => {
    calls.push({
      url: String(url),
      method: init?.method ?? "GET",
      body: init?.body ? JSON.parse(String(init.body)) : undefined,
    });
    return new Response(JSON.stringify(responseBody), { status });
  }) as typeof fetch;
  return calls;
}

const INCIDENT = {
  id: "inc_1",
  workspaceId: "ws_demo",
  agentId: null,
  status: "ACTIVE",
  summary: "Provider outage",
  openedBySubject: "user_1",
  clearedBySubject: null,
  openedAt: "2026-11-13T14:02:00.000Z",
  clearedAt: null,
};

test("listIncidents reads the workspace's active incidents", async () => {
  const calls = captureFetch([INCIDENT]);
  const rows = await new ApiClient({ baseUrl: "http://api.test" }).listIncidents();
  assert.equal(calls[0].method, "GET");
  assert.equal(calls[0].url, "http://api.test/v1/risk/incidents");
  assert.equal(rows[0].id, "inc_1");
});

test("openIncident sends the summary and omits agentId for a workspace stop", async () => {
  const calls = captureFetch(INCIDENT, 201);
  await new ApiClient({ baseUrl: "http://api.test" }).openIncident({ summary: "Provider outage" });
  assert.equal(calls[0].method, "POST");
  assert.equal(calls[0].url, "http://api.test/v1/risk/incidents");
  assert.deepEqual(calls[0].body, { summary: "Provider outage" });
});

test("openIncident scopes to one agent when given an agentId", async () => {
  const calls = captureFetch({ ...INCIDENT, agentId: "agt_1" }, 201);
  await new ApiClient({ baseUrl: "http://api.test" }).openIncident({ summary: "Odd spend", agentId: "agt_1" });
  assert.deepEqual(calls[0].body, { summary: "Odd spend", agentId: "agt_1" });
});

test("clearIncident posts to the clear route with no body", async () => {
  const calls = captureFetch({ ...INCIDENT, status: "CLEARED" });
  await new ApiClient({ baseUrl: "http://api.test" }).clearIncident("inc_1");
  assert.equal(calls[0].method, "POST");
  assert.equal(calls[0].url, "http://api.test/v1/risk/incidents/inc_1/clear");
  assert.equal(calls[0].body, undefined);
});
```

- [ ] **Step 2: Run to verify failure**

Run: `npm test`
Expected: FAIL — `listIncidents is not a function`.

- [ ] **Step 3: Implement the client**

In `src/lib/api/types.ts`, after `ApiAuditTimeline`:

```ts
export type ApiIncident = Schemas["IncidentResponseDto"];
```

In `src/lib/api/client.ts`, add `ApiIncident,` to the type import list (alphabetical, after `ApiErrorBody,`), then add after `getAuditTimeline`:

```ts
  async listIncidents(): Promise<ApiIncident[]> {
    return this.request("GET", "/v1/risk/incidents");
  }

  /** Omit `agentId` to stop every payment in the workspace; preflight then fails closed. */
  async openIncident(input: { summary: string; agentId?: string }): Promise<ApiIncident> {
    return this.request("POST", "/v1/risk/incidents", input);
  }

  async clearIncident(id: string): Promise<ApiIncident> {
    return this.request("POST", `/v1/risk/incidents/${encodeURIComponent(id)}/clear`);
  }
```

`openIncident` takes `agentId?: string` (not `null`) so a workspace stop sends no `agentId` key at all, matching the test.

- [ ] **Step 4: Create the UI types and mapper**

`src/features/incidents/types.ts`:

```ts
export type IncidentStatus = "ACTIVE" | "CLEARED";

export type Incident = {
  id: string;
  /** null = workspace-wide stop. */
  agentId: string | null;
  status: IncidentStatus;
  /** The reason given when it was opened. */
  summary: string;
  openedBy: string;
  openedAt: string;
  clearedBy: string | null;
  clearedAt: string | null;
};

export type IncidentScope =
  | { kind: "workspace" }
  | { kind: "agent"; agentId: string; agentName: string };
```

`src/features/incidents/mapApiIncident.ts`:

```ts
import type { ApiIncident } from "@/lib/api/types";
import type { Incident } from "./types";

export function mapApiIncident(row: ApiIncident): Incident {
  return {
    id: row.id,
    agentId: row.agentId ?? null,
    status: row.status,
    summary: row.summary,
    openedBy: row.openedBySubject,
    openedAt: row.openedAt,
    clearedBy: row.clearedBySubject ?? null,
    clearedAt: row.clearedAt ?? null,
  };
}
```

- [ ] **Step 5: Verify**

Run: `npm test && npm run typecheck`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/lib/api/types.ts src/lib/api/client.ts src/lib/api/client.test.ts src/features/incidents/types.ts src/features/incidents/mapApiIncident.ts
git commit -m "feat(api): typed client for risk incidents"
```

---

### Task 5: Incident rules (validation, selectors, consequence copy)

**Files:**
- Create: `src/features/incidents/incidentRules.ts`
- Test: `src/features/incidents/incidentRules.test.ts`

**Interfaces:**
- Consumes: `Incident`, `IncidentScope`, `mapApiIncident` (Task 4).
- Produces: `SUMMARY_MIN = 3`, `SUMMARY_MAX = 280`, `validateSummary(text: string): string | null`, `activeWorkspaceIncident(list: readonly Incident[]): Incident | null`, `activeAgentIncident(list: readonly Incident[], agentId: string): Incident | null`, `upsertIncidentIn(list: readonly Incident[], incident: Incident): Incident[]`, `openConsequences(scope: IncidentScope): string[]`, `clearConsequences(scope: IncidentScope): string[]`, `dialogCopy(mode: "open" | "clear", scope: IncidentScope): { title: string; confirm: string; cancel: string }`.

- [ ] **Step 1: Write the failing tests**

`src/features/incidents/incidentRules.test.ts`:

```ts
import assert from "node:assert/strict";
import test from "node:test";
import {
  activeAgentIncident,
  activeWorkspaceIncident,
  clearConsequences,
  dialogCopy,
  openConsequences,
  upsertIncidentIn,
  validateSummary,
} from "./incidentRules";
import { mapApiIncident } from "./mapApiIncident";
import type { Incident } from "./types";

const base: Incident = {
  id: "inc_1",
  agentId: null,
  status: "ACTIVE",
  summary: "Provider outage",
  openedBy: "user_1",
  openedAt: "2026-11-13T14:02:00.000Z",
  clearedBy: null,
  clearedAt: null,
};

test("mapApiIncident renames subjects and keeps a null agent as workspace scope", () => {
  const mapped = mapApiIncident({
    id: "inc_1",
    workspaceId: "ws_demo",
    agentId: null,
    status: "ACTIVE",
    summary: "Provider outage",
    openedBySubject: "user_1",
    clearedBySubject: null,
    openedAt: "2026-11-13T14:02:00.000Z",
    clearedAt: null,
  });
  assert.deepEqual(mapped, base);
});

test("a reason needs 3 to 280 characters after trimming", () => {
  assert.match(validateSummary("  ok ") ?? "", /at least 3/);
  assert.equal(validateSummary("Odd spend"), null);
  assert.match(validateSummary("x".repeat(281)) ?? "", /280/);
});

test("selectors find only active incidents of the right scope", () => {
  const agentOne: Incident = { ...base, id: "inc_2", agentId: "agt_1" };
  const cleared: Incident = { ...base, id: "inc_3", status: "CLEARED" };
  assert.equal(activeWorkspaceIncident([agentOne, cleared]), null);
  assert.equal(activeWorkspaceIncident([agentOne, base])?.id, "inc_1");
  assert.equal(activeAgentIncident([base, agentOne], "agt_1")?.id, "inc_2");
  assert.equal(activeAgentIncident([base], "agt_1"), null);
});

test("upsert replaces by id or prepends a new incident", () => {
  const cleared: Incident = { ...base, status: "CLEARED" };
  assert.deepEqual(upsertIncidentIn([base], cleared), [cleared]);
  const other: Incident = { ...base, id: "inc_9" };
  assert.deepEqual(upsertIncidentIn([base], other).map((i) => i.id), ["inc_9", "inc_1"]);
});

test("consequences name the scope and never promise more than the API guarantees", () => {
  const workspace = openConsequences({ kind: "workspace" });
  assert.match(workspace[0], /Every new payment request in this workspace will be BLOCKED/);
  assert.ok(workspace.some((line) => /already settled are not reversed/.test(line)));
  assert.ok(!workspace.some((line) => /pending/i.test(line)));
  const agent = openConsequences({ kind: "agent", agentId: "agt_1", agentName: "Scout" });
  assert.match(agent[0], /from Scout will be BLOCKED/);
  assert.match(clearConsequences({ kind: "workspace" })[0], /checked against spending rules again/);
});

test("dialog copy differs by mode and scope", () => {
  assert.deepEqual(dialogCopy("open", { kind: "workspace" }), {
    title: "Stop all payments?",
    confirm: "Stop all payments",
    cancel: "Keep running",
  });
  assert.equal(dialogCopy("clear", { kind: "agent", agentId: "a", agentName: "Scout" }).confirm, "Unfreeze Scout");
});
```

- [ ] **Step 2: Run to verify failure**

Run: `npm test`
Expected: FAIL — module `./incidentRules` not found.

- [ ] **Step 3: Implement**

`src/features/incidents/incidentRules.ts`:

```ts
import type { Incident, IncidentScope } from "./types";

export const SUMMARY_MIN = 3;
export const SUMMARY_MAX = 280;

export function validateSummary(text: string): string | null {
  const trimmed = text.trim();
  if (trimmed.length < SUMMARY_MIN) {
    return "Give a short reason (at least 3 characters). It is kept in the audit trail.";
  }
  if (trimmed.length > SUMMARY_MAX) {
    return `Keep the reason to ${SUMMARY_MAX} characters or fewer.`;
  }
  return null;
}

export function activeWorkspaceIncident(list: readonly Incident[]): Incident | null {
  return list.find((incident) => incident.status === "ACTIVE" && incident.agentId === null) ?? null;
}

export function activeAgentIncident(list: readonly Incident[], agentId: string): Incident | null {
  return list.find((incident) => incident.status === "ACTIVE" && incident.agentId === agentId) ?? null;
}

export function upsertIncidentIn(list: readonly Incident[], incident: Incident): Incident[] {
  return list.some((item) => item.id === incident.id)
    ? list.map((item) => (item.id === incident.id ? incident : item))
    : [incident, ...list];
}

/** Effects of opening, in plain words. Describes what the backend does; computes nothing. */
export function openConsequences(scope: IncidentScope): string[] {
  const subject =
    scope.kind === "workspace"
      ? "Every new payment request in this workspace will be BLOCKED until someone clears this."
      : `Every new payment request from ${scope.agentName} will be BLOCKED until someone clears this.`;
  return [
    subject,
    ...(scope.kind === "agent" ? ["Other agents keep working under their own spending rules."] : []),
    "Payments already settled are not reversed.",
    "Your reason, your name and the time are recorded.",
  ];
}

export function clearConsequences(scope: IncidentScope): string[] {
  return [
    scope.kind === "workspace"
      ? "Payment requests will be checked against spending rules again."
      : `Payment requests from ${scope.agentName} will be checked against its spending rules again.`,
    "Who cleared it and when is recorded.",
  ];
}

export function dialogCopy(
  mode: "open" | "clear",
  scope: IncidentScope,
): { title: string; confirm: string; cancel: string } {
  if (scope.kind === "workspace") {
    return mode === "open"
      ? { title: "Stop all payments?", confirm: "Stop all payments", cancel: "Keep running" }
      : { title: "Resume payments?", confirm: "Resume payments", cancel: "Keep stopped" };
  }
  return mode === "open"
    ? { title: `Freeze ${scope.agentName}?`, confirm: `Freeze ${scope.agentName}`, cancel: "Keep running" }
    : { title: `Unfreeze ${scope.agentName}?`, confirm: `Unfreeze ${scope.agentName}`, cancel: "Keep frozen" };
}
```

- [ ] **Step 4: Verify**

Run: `npm test`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/features/incidents/incidentRules.ts src/features/incidents/incidentRules.test.ts
git commit -m "feat(incidents): validation, selectors and consequence copy"
```

---

### Task 6: Open/clear actions and the shared store

**Files:**
- Create: `src/features/incidents/incidentActions.ts`
- Test: `src/features/incidents/incidentActions.test.ts`
- Create: `src/features/incidents/incidentsStore.ts`

**Interfaces:**
- Consumes: `ApiClient` (Task 4), `describeApiError`/`ApiFailure` (`src/lib/api/describeApiError.ts`), rules (Task 5).
- Produces:
  - `DEMO_ACTOR = "You (demo session)"`
  - `type IncidentApi = Pick<ApiClient, "openIncident" | "clearIncident">`
  - `type ActionResult = { ok: true; incident: Incident } | { ok: false; failure: ApiFailure; field: boolean }`
  - `openIncidentAction(input: { api: IncidentApi | null; scope: IncidentScope; summary: string; now?: () => string }): Promise<ActionResult>`
  - `clearIncidentAction(input: { api: IncidentApi | null; incident: Incident; now?: () => string }): Promise<ActionResult>`
  - Store: `type IncidentsLoad = { status: "idle" | "loading" | "ready" | "failed"; failure: ApiFailure | null }`, `setIncidentsLoading()`, `setIncidents(list: readonly Incident[])`, `markDemoReady()`, `setIncidentsFailed(failure: ApiFailure)`, `upsertIncident(incident: Incident)`, `reloadIncidents()`, `useIncidentsSnapshot(): { incidents: readonly Incident[]; load: IncidentsLoad; reloadKey: number }`.

- [ ] **Step 1: Write the failing tests**

`src/features/incidents/incidentActions.test.ts`:

```ts
import assert from "node:assert/strict";
import test from "node:test";
import { ApiClientError } from "@/lib/api/client";
import type { ApiIncident } from "@/lib/api/types";
import { clearIncidentAction, DEMO_ACTOR, openIncidentAction, type IncidentApi } from "./incidentActions";
import type { Incident } from "./types";

const NOW = () => "2026-11-13T14:02:00.000Z";

const row: ApiIncident = {
  id: "inc_1",
  workspaceId: "ws_demo",
  agentId: null,
  status: "ACTIVE",
  summary: "Provider outage",
  openedBySubject: "user_1",
  clearedBySubject: null,
  openedAt: NOW(),
  clearedAt: null,
};

function fakeApi(overrides: Partial<IncidentApi> = {}) {
  const calls: unknown[] = [];
  const api: IncidentApi = {
    openIncident: async (input) => {
      calls.push(input);
      return row;
    },
    clearIncident: async (id) => {
      calls.push(id);
      return { ...row, status: "CLEARED", clearedBySubject: "user_1", clearedAt: NOW() };
    },
    ...overrides,
  };
  return { api, calls };
}

test("an invalid reason fails as a field error and never calls the API", async () => {
  const { api, calls } = fakeApi();
  const result = await openIncidentAction({ api, scope: { kind: "workspace" }, summary: " x " });
  assert.equal(result.ok, false);
  assert.equal(!result.ok && result.field, true);
  assert.equal(calls.length, 0);
});

test("a live workspace stop sends the trimmed reason without an agentId", async () => {
  const { api, calls } = fakeApi();
  const result = await openIncidentAction({ api, scope: { kind: "workspace" }, summary: "  Provider outage " });
  assert.deepEqual(calls[0], { summary: "Provider outage" });
  assert.equal(result.ok && result.incident.openedBy, "user_1");
});

test("a live agent freeze sends the agentId", async () => {
  const { api, calls } = fakeApi();
  await openIncidentAction({ api, scope: { kind: "agent", agentId: "agt_1", agentName: "Scout" }, summary: "Odd spend" });
  assert.deepEqual(calls[0], { summary: "Odd spend", agentId: "agt_1" });
});

test("demo mode creates a local incident attributed to the demo actor", async () => {
  const result = await openIncidentAction({ api: null, scope: { kind: "workspace" }, summary: "Drill", now: NOW });
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.incident.openedBy, DEMO_ACTOR);
    assert.equal(result.incident.agentId, null);
    assert.equal(result.incident.status, "ACTIVE");
    assert.match(result.incident.id, /^demo_inc_/);
  }
});

test("an API failure says nothing was changed and is not a field error", async () => {
  const { api } = fakeApi({
    openIncident: async () => {
      throw new ApiClientError(403, { code: "FORBIDDEN", message: "no", correlationId: "c1" });
    },
  });
  const result = await openIncidentAction({ api, scope: { kind: "workspace" }, summary: "Provider outage" });
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.field, false);
    assert.match(result.failure.text, /Nothing was changed/);
  }
});

test("clearing live maps the cleared incident; clearing in demo marks it cleared locally", async () => {
  const active: Incident = {
    id: "inc_1",
    agentId: null,
    status: "ACTIVE",
    summary: "Provider outage",
    openedBy: "user_1",
    openedAt: NOW(),
    clearedBy: null,
    clearedAt: null,
  };
  const { api, calls } = fakeApi();
  const live = await clearIncidentAction({ api, incident: active });
  assert.equal(calls[0], "inc_1");
  assert.equal(live.ok && live.incident.status, "CLEARED");

  const demo = await clearIncidentAction({ api: null, incident: active, now: NOW });
  assert.equal(demo.ok && demo.incident.clearedBy, DEMO_ACTOR);
  assert.equal(demo.ok && demo.incident.clearedAt, NOW());
});
```

- [ ] **Step 2: Run to verify failure**

Run: `npm test`
Expected: FAIL — module `./incidentActions` not found.

- [ ] **Step 3: Implement the actions**

`src/features/incidents/incidentActions.ts`:

```ts
import type { ApiClient } from "@/lib/api/client";
import { describeApiError, type ApiFailure } from "@/lib/api/describeApiError";
import { validateSummary } from "./incidentRules";
import { mapApiIncident } from "./mapApiIncident";
import type { Incident, IncidentScope } from "./types";

export const DEMO_ACTOR = "You (demo session)";

/** `null` means demo mode: no API is configured, so the change lives in this tab only. */
export type IncidentApi = Pick<ApiClient, "openIncident" | "clearIncident">;

export type ActionResult =
  | { ok: true; incident: Incident }
  | { ok: false; failure: ApiFailure; field: boolean };

const isoNow = () => new Date().toISOString();

export async function openIncidentAction(input: {
  api: IncidentApi | null;
  scope: IncidentScope;
  summary: string;
  now?: () => string;
}): Promise<ActionResult> {
  const invalid = validateSummary(input.summary);
  if (invalid) {
    return { ok: false, field: true, failure: { tone: "danger", text: invalid, retryable: false } };
  }
  const summary = input.summary.trim();
  const agentId = input.scope.kind === "agent" ? input.scope.agentId : null;

  if (!input.api) {
    const now = (input.now ?? isoNow)();
    return {
      ok: true,
      incident: {
        id: `demo_inc_${now}`,
        agentId,
        status: "ACTIVE",
        summary,
        openedBy: DEMO_ACTOR,
        openedAt: now,
        clearedBy: null,
        clearedAt: null,
      },
    };
  }

  try {
    const row = await input.api.openIncident(agentId ? { summary, agentId } : { summary });
    return { ok: true, incident: mapApiIncident(row) };
  } catch (error) {
    return { ok: false, field: false, failure: describeApiError(error, { mode: "saving", subject: "incidents" }) };
  }
}

export async function clearIncidentAction(input: {
  api: IncidentApi | null;
  incident: Incident;
  now?: () => string;
}): Promise<ActionResult> {
  if (!input.api) {
    return {
      ok: true,
      incident: { ...input.incident, status: "CLEARED", clearedBy: DEMO_ACTOR, clearedAt: (input.now ?? isoNow)() },
    };
  }
  try {
    const row = await input.api.clearIncident(input.incident.id);
    return { ok: true, incident: mapApiIncident(row) };
  } catch (error) {
    return { ok: false, field: false, failure: describeApiError(error, { mode: "saving", subject: "incidents" }) };
  }
}
```

- [ ] **Step 4: Implement the store**

`src/features/incidents/incidentsStore.ts`:

```ts
"use client";

import { useSyncExternalStore } from "react";
import type { ApiFailure } from "@/lib/api/describeApiError";
import { upsertIncidentIn } from "./incidentRules";
import type { Incident } from "./types";

export type IncidentsLoad = { status: "idle" | "loading" | "ready" | "failed"; failure: ApiFailure | null };

type Snapshot = { incidents: readonly Incident[]; load: IncidentsLoad; reloadKey: number };

/** Stable server snapshot: nothing is known until the client loads. */
const INITIAL: Snapshot = { incidents: [], load: { status: "idle", failure: null }, reloadKey: 0 };

let snapshot: Snapshot = INITIAL;
const listeners = new Set<() => void>();

function set(next: Snapshot) {
  snapshot = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function setIncidentsLoading() {
  set({ ...snapshot, load: { status: "loading", failure: null } });
}

export function setIncidents(list: readonly Incident[]) {
  set({ ...snapshot, incidents: list, load: { status: "ready", failure: null } });
}

/** Demo mode: nothing to fetch; keep any incidents opened in this tab. */
export function markDemoReady() {
  set({ ...snapshot, load: { status: "ready", failure: null } });
}

/** A failed load keeps the last known list but says the state is unknown. */
export function setIncidentsFailed(failure: ApiFailure) {
  set({ ...snapshot, load: { status: "failed", failure } });
}

export function upsertIncident(incident: Incident) {
  set({ ...snapshot, incidents: upsertIncidentIn(snapshot.incidents, incident) });
}

export function reloadIncidents() {
  set({ ...snapshot, reloadKey: snapshot.reloadKey + 1 });
}

export function useIncidentsSnapshot(): Snapshot {
  return useSyncExternalStore(subscribe, () => snapshot, () => INITIAL);
}
```

- [ ] **Step 5: Verify**

Run: `npm test && npm run typecheck`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/features/incidents/incidentActions.ts src/features/incidents/incidentActions.test.ts src/features/incidents/incidentsStore.ts
git commit -m "feat(incidents): open/clear actions for live and demo, shared store"
```

---

### Task 7: The confirmation dialog

**Files:**
- Create: `src/features/incidents/IncidentDialog.tsx`

**Interfaces:**
- Consumes: Tasks 5–6.
- Produces: `IncidentDialog(props: { mode: "open" | "clear"; scope: IncidentScope; incident?: Incident; api: IncidentApi | null; onClose: () => void })`; `useIncidentApi(workspaceId: string): IncidentApi | null`.

Read `src/components/ui/Drawer.tsx` first: it shows how this codebase drives native `<dialog>` (`showModal`, focus, `onClose`). Follow the same approach.

- [ ] **Step 1: Implement**

`src/features/incidents/IncidentDialog.tsx`:

```tsx
"use client";

import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from "react";
import { Button, Notice } from "@/components/ui";
import { ApiClient } from "@/lib/api/client";
import type { ApiFailure } from "@/lib/api/describeApiError";
import { clearIncidentAction, openIncidentAction, type IncidentApi } from "./incidentActions";
import { clearConsequences, dialogCopy, openConsequences, SUMMARY_MAX } from "./incidentRules";
import { upsertIncident } from "./incidentsStore";
import type { Incident, IncidentScope } from "./types";

/** `null` in demo mode, so actions stay in this tab and say so. */
export function useIncidentApi(workspaceId: string): IncidentApi | null {
  return useMemo(() => {
    const client = new ApiClient({ workspaceId });
    return client.isConfigured() ? client : null;
  }, [workspaceId]);
}

type Props = {
  mode: "open" | "clear";
  scope: IncidentScope;
  /** Required when mode is "clear". */
  incident?: Incident;
  api: IncidentApi | null;
  onClose: () => void;
};

export function IncidentDialog({ mode, scope, incident, api, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [summary, setSummary] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [failure, setFailure] = useState<ApiFailure | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const titleId = useId();
  const reasonId = useId();
  const errorId = useId();
  const copy = dialogCopy(mode, scope);
  const lines = mode === "open" ? openConsequences(scope) : clearConsequences(scope);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setFailure(null);
    const result =
      mode === "open"
        ? await openIncidentAction({ api, scope, summary })
        : incident
          ? await clearIncidentAction({ api, incident })
          : null;
    setSubmitting(false);
    if (!result) return;
    if (result.ok) {
      upsertIncident(result.incident);
      onClose();
      return;
    }
    if (result.field) setFieldError(result.failure.text);
    else setFailure(result.failure);
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        if (!submitting) onClose();
      }}
      className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-xl bg-white p-5 text-ink shadow-xl backdrop:bg-[#121f5c66] sm:p-6"
    >
      <form onSubmit={submit} className="space-y-4">
        <h2 id={titleId} className="font-display text-xl font-semibold tracking-tight">
          {copy.title}
        </h2>
        <ul className="list-disc space-y-1 pl-5 text-sm leading-relaxed">
          {lines.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>

        {mode === "open" ? (
          <div className="space-y-1.5">
            <label htmlFor={reasonId} className="block text-sm font-semibold">
              Reason
            </label>
            <textarea
              id={reasonId}
              autoFocus
              rows={3}
              maxLength={SUMMARY_MAX + 20}
              value={summary}
              aria-invalid={fieldError ? true : undefined}
              aria-describedby={fieldError ? errorId : undefined}
              onChange={(event) => {
                setSummary(event.target.value);
                if (fieldError) setFieldError(null);
              }}
              className="w-full rounded-lg border border-ink/15 px-3 py-2 text-sm focus:border-brand-indigo focus:outline-none"
              placeholder="What happened, e.g. provider outage on Orbital Search"
            />
            {fieldError ? (
              <p id={errorId} className="text-sm text-bad-ink">
                {fieldError}
              </p>
            ) : null}
          </div>
        ) : incident ? (
          <p className="rounded-lg bg-bad-soft px-3 py-2 text-sm text-bad-ink">Stopped for: {incident.summary}</p>
        ) : null}

        {api === null ? (
          <p className="text-xs text-brand-muted">Demo session: this is kept in this browser tab only. No API call is made.</p>
        ) : null}

        <div aria-live="polite">{failure ? <Notice tone={failure.tone}>{failure.text}</Notice> : null}</div>

        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="secondary" autoFocus={mode === "clear"} disabled={submitting} onClick={onClose}>
            {copy.cancel}
          </Button>
          <Button type="submit" variant={mode === "open" ? "dangerSolid" : "primary"} disabled={submitting}>
            {submitting ? "Saving…" : copy.confirm}
          </Button>
        </div>
      </form>
    </dialog>
  );
}
```

The textarea `maxLength` is slightly above 280 on purpose, so an over-long paste shows the validation message instead of being cut off silently.

- [ ] **Step 2: Verify**

Run: `npm run typecheck && npm run lint`
Expected: PASS.

- [ ] **Step 3: Commit**

```bash
git add src/features/incidents/IncidentDialog.tsx
git commit -m "feat(incidents): confirmation dialog for opening and clearing incidents"
```

---

### Task 8: Header control, incident bar and loader in the console shell

**Files:**
- Create: `src/features/incidents/IncidentsSync.tsx`
- Create: `src/features/incidents/StopPaymentsControl.tsx`
- Create: `src/features/incidents/IncidentBar.tsx`
- Modify: `src/features/dashboard/ConsoleShell.tsx` (imports; header tools row; `<main>` content)

**Interfaces:**
- Consumes: Tasks 1, 5–7.
- Produces: `IncidentsSync({ workspaceId })`, `StopPaymentsControl({ role, workspaceId })`, `IncidentBar({ role, workspaceId })`.

- [ ] **Step 1: Loader**

`src/features/incidents/IncidentsSync.tsx`:

```tsx
"use client";

import { useEffect } from "react";
import { ApiClient } from "@/lib/api/client";
import { describeApiError } from "@/lib/api/describeApiError";
import { markDemoReady, setIncidents, setIncidentsFailed, setIncidentsLoading, useIncidentsSnapshot } from "./incidentsStore";
import { mapApiIncident } from "./mapApiIncident";

/** Loads active incidents once per console session (and on "Check again"). Renders nothing. */
export function IncidentsSync({ workspaceId }: { workspaceId: string }) {
  const { reloadKey } = useIncidentsSnapshot();

  useEffect(() => {
    const api = new ApiClient({ workspaceId });
    if (!api.isConfigured()) {
      markDemoReady();
      return;
    }
    let cancelled = false;
    setIncidentsLoading();
    (async () => {
      try {
        await api.bootstrapDemo();
        const rows = await api.listIncidents();
        if (!cancelled) setIncidents(rows.map(mapApiIncident));
      } catch (error) {
        if (!cancelled) setIncidentsFailed(describeApiError(error, { mode: "loading", subject: "incidents" }));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [workspaceId, reloadKey]);

  return null;
}
```

- [ ] **Step 2: Header control**

`src/features/incidents/StopPaymentsControl.tsx`:

```tsx
"use client";

import { useState } from "react";
import { Button } from "@/components/ui";
import { can, WorkspacePermissions } from "@/lib/auth/permissions";
import type { SessionRole } from "@/lib/auth/types";
import { IncidentDialog, useIncidentApi } from "./IncidentDialog";
import { activeWorkspaceIncident } from "./incidentRules";
import { useIncidentsSnapshot } from "./incidentsStore";

/**
 * Owner/admin only (UX; the API decides). Hidden while a stop is active: the bar offers Resume.
 * Enabled when loading failed, because not knowing the current state must never block an emergency stop.
 */
export function StopPaymentsControl({ role, workspaceId }: { role: SessionRole; workspaceId: string }) {
  const { incidents, load } = useIncidentsSnapshot();
  const api = useIncidentApi(workspaceId);
  const [open, setOpen] = useState(false);

  if (!can(role, WorkspacePermissions.INCIDENTS_WRITE)) return null;
  if (activeWorkspaceIncident(incidents)) return null;

  const checking = load.status === "idle" || load.status === "loading";

  return (
    <>
      <Button
        variant="danger"
        className="min-h-10 px-3"
        aria-label="Stop all payments"
        title={checking ? "Checking whether payments are already stopped…" : "Stop all payments"}
        disabled={checking}
        onClick={() => setOpen(true)}
      >
        <svg viewBox="0 0 16 16" className="h-4 w-4" aria-hidden="true">
          <rect x="3.5" y="3.5" width="9" height="9" rx="1.5" fill="currentColor" />
        </svg>
        <span className="hidden min-[520px]:inline">Stop all payments</span>
      </Button>
      {open ? <IncidentDialog mode="open" scope={{ kind: "workspace" }} api={api} onClose={() => setOpen(false)} /> : null}
    </>
  );
}
```

- [ ] **Step 3: Incident bar**

`src/features/incidents/IncidentBar.tsx`:

```tsx
"use client";

import { useState } from "react";
import { Button, Notice } from "@/components/ui";
import { can, WorkspacePermissions } from "@/lib/auth/permissions";
import type { SessionRole } from "@/lib/auth/types";
import { formatUtc } from "@/lib/format";
import { IncidentDialog, useIncidentApi } from "./IncidentDialog";
import { activeWorkspaceIncident } from "./incidentRules";
import { reloadIncidents, useIncidentsSnapshot } from "./incidentsStore";

/** Shown on every console page. Agent freezes appear on the agent and on Home, not here. */
export function IncidentBar({ role, workspaceId }: { role: SessionRole; workspaceId: string }) {
  const { incidents, load } = useIncidentsSnapshot();
  const api = useIncidentApi(workspaceId);
  const [clearing, setClearing] = useState(false);
  const active = activeWorkspaceIncident(incidents);

  return (
    <div aria-live="polite">
      {load.status === "failed" && load.failure ? (
        <Notice tone="warning" className="mb-6">
          <p>Could not check whether payments are stopped. {load.failure.text}</p>
          {load.failure.retryable ? (
            <Button variant="secondary" className="mt-2" onClick={reloadIncidents}>
              Check again
            </Button>
          ) : null}
        </Notice>
      ) : null}

      {active ? (
        <div role="alert" className="mb-6 flex flex-wrap items-center gap-3 rounded-xl bg-bad-soft px-4 py-3 text-sm text-bad-ink">
          <p className="min-w-0 flex-1 basis-64 leading-relaxed">
            <strong className="font-semibold">All payments are blocked</strong> since {formatUtc(active.openedAt)} by{" "}
            {active.openedBy}: {active.summary}
          </p>
          {can(role, WorkspacePermissions.INCIDENTS_WRITE) ? (
            <Button variant="secondary" onClick={() => setClearing(true)}>
              Resume payments
            </Button>
          ) : null}
        </div>
      ) : null}

      {clearing && active ? (
        <IncidentDialog mode="clear" scope={{ kind: "workspace" }} incident={active} api={api} onClose={() => setClearing(false)} />
      ) : null}
    </div>
  );
}
```

- [ ] **Step 4: Mount in the shell**

In `src/features/dashboard/ConsoleShell.tsx`, add imports:

```ts
import { IncidentBar } from "@/features/incidents/IncidentBar";
import { IncidentsSync } from "@/features/incidents/IncidentsSync";
import { StopPaymentsControl } from "@/features/incidents/StopPaymentsControl";
```

In the header tools row, insert the control directly before `<DemoRoleSwitcher role={session.role} />`:

```tsx
                <StopPaymentsControl role={session.role} workspaceId={session.workspaceId} />
```

Replace `<div className="mx-auto w-full max-w-6xl">{children}</div>` inside `<main>` with:

```tsx
            <div className="mx-auto w-full max-w-6xl">
              <IncidentsSync workspaceId={session.workspaceId} />
              <IncidentBar role={session.role} workspaceId={session.workspaceId} />
              {children}
            </div>
```

- [ ] **Step 5: Verify**

Run: `npm run typecheck && npm run lint && npm test`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/features/incidents/IncidentsSync.tsx src/features/incidents/StopPaymentsControl.tsx src/features/incidents/IncidentBar.tsx src/features/dashboard/ConsoleShell.tsx
git commit -m "feat(incidents): stop all payments from the console header with a page-wide stopped bar"
```

---

### Task 9: Freeze on agent detail, frozen agents on Home, Approvals copy

**Files:**
- Create: `src/features/incidents/FreezeAgentControl.tsx`
- Modify: `src/features/agents/AgentDetailPage.tsx:224-246`
- Modify: `src/features/dashboard/OverviewPage.tsx:8,23,89`
- Modify: `src/features/approvals/ApprovalsPage.tsx:209`

**Interfaces:**
- Consumes: Tasks 1, 5–7.
- Produces: `FreezeAgentControl({ agent: { id: string; name: string; status: "ACTIVE" | "PAUSED" | "REVOKED" }; role: SessionRole; workspaceId: string })`.

- [ ] **Step 1: Freeze control**

`src/features/incidents/FreezeAgentControl.tsx`:

```tsx
"use client";

import { useState } from "react";
import { Button } from "@/components/ui";
import { can, WorkspacePermissions } from "@/lib/auth/permissions";
import type { SessionRole } from "@/lib/auth/types";
import { formatUtc } from "@/lib/format";
import { IncidentDialog, useIncidentApi } from "./IncidentDialog";
import { activeAgentIncident } from "./incidentRules";
import { useIncidentsSnapshot } from "./incidentsStore";

type AgentRef = { id: string; name: string; status: "ACTIVE" | "PAUSED" | "REVOKED" };

/** The emergency version of pause: opens an agent-scoped incident with a recorded reason. */
export function FreezeAgentControl({ agent, role, workspaceId }: { agent: AgentRef; role: SessionRole; workspaceId: string }) {
  const { incidents, load } = useIncidentsSnapshot();
  const api = useIncidentApi(workspaceId);
  const [mode, setMode] = useState<"open" | "clear" | null>(null);
  const frozen = activeAgentIncident(incidents, agent.id);
  const allowed = can(role, WorkspacePermissions.INCIDENTS_WRITE);
  const checking = load.status === "idle" || load.status === "loading";

  if (agent.status === "REVOKED") return null;

  return (
    <div className="space-y-2">
      {frozen ? (
        <div role="status" className="rounded-xl bg-bad-soft px-4 py-3 text-sm leading-relaxed text-bad-ink">
          <strong className="font-semibold">Frozen</strong> since {formatUtc(frozen.openedAt)} by {frozen.openedBy}: {frozen.summary}.
          Every payment request from {agent.name} is blocked.
        </div>
      ) : null}
      {allowed ? (
        frozen ? (
          <Button variant="secondary" onClick={() => setMode("clear")}>
            Unfreeze {agent.name}
          </Button>
        ) : (
          <Button variant="danger" disabled={checking} onClick={() => setMode("open")}>
            Freeze {agent.name}…
          </Button>
        )
      ) : null}
      {mode ? (
        <IncidentDialog
          mode={mode}
          scope={{ kind: "agent", agentId: agent.id, agentName: agent.name }}
          incident={frozen ?? undefined}
          api={api}
          onClose={() => setMode(null)}
        />
      ) : null}
    </div>
  );
}
```

- [ ] **Step 2: Mount on agent detail**

In `src/features/agents/AgentDetailPage.tsx`, import `FreezeAgentControl` from `@/features/incidents/FreezeAgentControl` and insert directly after `<StatusNotice agent={agent} />` (line 224):

```tsx
      <FreezeAgentControl agent={agent} role={role} workspaceId={workspaceId} />
```

`agent` is the page's `Agent` type, which has `id`, `name` and `status` of the same union; if typecheck reports a mismatch, pass `{ id: agent.id, name: agent.name, status: agent.status }`.

- [ ] **Step 3: Frozen agents in Home "Needs attention"**

In `src/features/dashboard/OverviewPage.tsx`:
- Add imports: `import { useIncidentsSnapshot } from "@/features/incidents/incidentsStore";`
- After `const pending = usePendingApprovals();` (line 23) add `const { incidents } = useIncidentsSnapshot();`
- After `const approvalItems = attention.length;` (line 89) add:

```ts
  // Workspace-wide stops already show in the bar on every page; agent freezes surface here.
  incidents
    .filter((incident) => incident.status === "ACTIVE" && incident.agentId !== null)
    .forEach((incident) => {
      const name = INITIAL_AGENTS.find((agent) => agent.id === incident.agentId)?.name ?? "An agent";
      attention.unshift({
        id: incident.id,
        text: `${name} is frozen: ${incident.summary}. Its payment requests are blocked.`,
        href: `/agents/${incident.agentId}`,
        cta: "Open agent",
      });
    });
```

Placing this after `approvalItems` is computed keeps `otherAttentionCount` correct (freezes count as "other attention").

- [ ] **Step 4: Fix the outdated Approvals copy**

In `src/features/approvals/ApprovalsPage.tsx` line 209, replace

```ts
            ? `Approved ${formatAmount(mapped.amount, mapped.asset)} to ${mapped.providerName}. Settlement is not wired yet — decision is recorded.`
```

with

```ts
            ? `Approved ${formatAmount(mapped.amount, mapped.asset)} to ${mapped.providerName}. The decision is recorded. Settlement is a separate step and uses a stub adapter in this build, so no funds moved.`
```

- [ ] **Step 5: Verify**

Run: `npm run typecheck && npm run lint && npm test`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/features/incidents/FreezeAgentControl.tsx src/features/agents/AgentDetailPage.tsx src/features/dashboard/OverviewPage.tsx src/features/approvals/ApprovalsPage.tsx
git commit -m "feat(incidents): freeze agents from their detail page and surface freezes on Home"
```

---

### Task 10: End-to-end verification in the running app

**Files:** none changed unless a check fails (fix in the owning task's files, then re-run).

- [ ] **Step 1: Full checks**

Run: `npm test && npm run typecheck && npm run lint && npm run build`
Expected: all PASS. Paste the summary lines into the PR description.

- [ ] **Step 2: Demo mode walkthrough** (`npm run dev`, no `NEXT_PUBLIC_API_BASE_URL`)

Use the demo role switcher for each role.

| Check | Expected |
| --- | --- |
| Nav as Owner / Finance admin | 8 items; no "Policy simulator", no "Provider studio" |
| Nav as Developer | No Approvals, no Audit |
| Nav as Reviewer | Approvals and Audit present; no Stop button in header |
| `/preflight` and `/provider` signed out | Redirect to `/login` |
| Stop as Owner, empty reason | Field error "at least 3 characters"; dialog stays open |
| Stop as Owner, reason "Drill" | Dialog closes; red bar on every page with "You (demo session)" and the UTC time; Stop button gone |
| Escape while dialog open | Dialog closes, nothing changes |
| Resume from bar | Confirm-only dialog showing "Stopped for: Drill"; bar disappears |
| Freeze an agent on `/agents/[id]` | Frozen notice on the agent; Home "Needs attention" lists it first |
| Revoked agent | No freeze control |
| `/settings` as each role | "Your role" badge on the right card; abilities match the role |

- [ ] **Step 3: Live API walkthrough** (backend running, `NEXT_PUBLIC_API_BASE_URL` set)

| Check | Expected |
| --- | --- |
| Stop as Owner | `POST /v1/risk/incidents` with `{ summary }` only; bar shows `openedBySubject` |
| Reload the page | Bar still shown (loaded from `GET /v1/risk/incidents`) |
| Run a preflight while stopped (`/preflight`) | BLOCK |
| Resume | `POST /v1/risk/incidents/{id}/clear` with no body; bar gone |
| Stop the backend, reload | Warning "Could not check whether payments are stopped" with "Check again"; Stop button still enabled |
| Backend returns 403 on open | Dialog shows the role message ending "Nothing was changed"; no bar appears |

- [ ] **Step 4: Responsive**

At 360, 390, 480, 768 and 1024px: the header fits (Stop is icon-only below 520px and keeps its accessible name), the bar wraps without horizontal scroll, the dialog fits with 16px side margins.

- [ ] **Step 5: Commit any fixes**

```bash
git add -A
git commit -m "fix(incidents): address verification findings"
```

Skip this step if nothing changed.
