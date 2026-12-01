# Agents home + Budgets spreadsheet Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rename Spending rules to Budgets as a fleet spreadsheet, open `PolicyModal` from Agents in place, keep shareable `/policies?agent=` deep links — per `docs/specs/2026-12-01-agents-budgets-combine-design.md`.

**Architecture:** Keep route `/policies` and `features/policies` publish/draft/mapping code. Replace Cards/List on that page with one dense table. Agents list CTAs call an in-page modal host instead of navigating. Spotlight / `rulesHref` still lands on Budgets + modal.

**Tech Stack:** Next.js app router, existing UI kit (`Button`, `ListHeader`, `Modal`, `PolicyModal`), no new dependencies.

## Global Constraints

- URL path stays `/policies` (no `/budgets` alias).
- Nav label becomes **Budgets**; product copy on that page says Budgets.
- No inline cell editing; publish remains two-step via `PolicyModal`.
- No API / RBAC / schema changes.
- Prefer delete of Cards/List helpers over feature flags.
- Do not recreate financial rules in the browser; reuse `features/policies` helpers.

---

## File map

| File | Responsibility |
| --- | --- |
| `src/features/dashboard/nav.ts` | Nav label Budgets |
| `src/features/dashboard/nav.test.ts` | Assert Budgets label |
| `src/app/(dashboard)/policies/page.tsx` | Document title Budgets |
| `src/features/policies/PolicyRow.tsx` | Spreadsheet row (tabular columns) |
| `src/features/policies/PolicyTable.tsx` | Spreadsheet-only list (no view prop) |
| `src/features/policies/PolicyToolbar.tsx` | Drop ViewSwitch |
| `src/features/policies/PoliciesPage.tsx` | Budgets copy; no view state |
| `src/features/policies/PolicyTile.tsx` | Delete |
| `src/features/policies/policyView.ts` / `usePolicyView.ts` / `policyView.test.ts` | Delete |
| `src/features/policies/buildAgentPolicy.ts` (+ test) | Agent + RulesState → AgentPolicy for Agents modal |
| `src/features/policies/PolicyModalHost.tsx` | Shared open/edit/publish wiring around `PolicyModal` |
| `src/features/agents/agentItem.tsx` | Optional `onOpenRules` callback |
| `src/features/agents/AgentRow.tsx` / `AgentTile.tsx` | Button vs link when callback provided |
| `src/features/agents/AgentsPage.tsx` | Host modal; post-create opens modal |
| `src/features/agents/AttentionSpotlight.tsx` | Keep `rulesHref` (Budgets deep link) |
| `DESIGN.md` | Rewrite Spending rules → Budgets section |

---

### Task 1: Nav + document title → Budgets

**Files:**
- Modify: `src/features/dashboard/nav.ts`
- Modify: `src/features/dashboard/nav.test.ts`
- Modify: `src/app/(dashboard)/policies/page.tsx`

**Interfaces:**
- Produces: `DASHBOARD_NAV` item `{ href: "/policies", label: "Budgets", ... }`

- [ ] **Step 1: Write the failing test**

In `nav.test.ts`, add:

```ts
it("labels the /policies route 'Budgets'", () => {
  assert.equal(DASHBOARD_NAV.find((item) => item.href === "/policies")?.label, "Budgets");
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx tsx --test src/features/dashboard/nav.test.ts`

Expected: FAIL — label is still `Spending rules`

- [ ] **Step 3: Implement nav + metadata**

In `nav.ts`, change the policies item label to `"Budgets"`.

In `policies/page.tsx`:

```ts
export const metadata: Metadata = { title: "Budgets — Aegora" };
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx tsx --test src/features/dashboard/nav.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/features/dashboard/nav.ts src/features/dashboard/nav.test.ts "src/app/(dashboard)/policies/page.tsx"
git commit -m "feat(nav): rename Spending rules to Budgets"
```

---

### Task 2: Spreadsheet row + table (drop Cards/List)

**Files:**
- Modify: `src/features/policies/PolicyRow.tsx`
- Modify: `src/features/policies/PolicyTable.tsx`
- Modify: `src/features/policies/PolicyToolbar.tsx`
- Delete after Task 3 wires page: `PolicyTile.tsx`, `policyView.ts`, `usePolicyView.ts`, `policyView.test.ts`

**Interfaces:**
- Consumes: existing `AgentPolicy`, `RowState`, `onOpen`, `onRetry`, `LIMITS`
- Produces:
  - `POLICY_GRID` — desktop columns: Agent · Status · Daily · Per-pay · Review · Meta · Action
  - `PolicyTable({ policies, load, canWrite, onOpen, onRetry })` — **no** `view` prop
  - `PolicyToolbar` — **no** `view` / `onViewChange`

- [ ] **Step 1: Rewrite `POLICY_GRID` + row cells for spreadsheet scan**

Keep AgentEmblem + name/id. Status badge stays. Put the three `LIMITS` amounts in dedicated columns (tabular nums). Add a meta column: `asset · network` and `vN` / hash short form when `hasPolicy`. Keep warn tint for no-rules. Action: Set rules / View / Retry (secondary, quiet border for Set rules).

Suggested grid:

```ts
export const POLICY_GRID =
  "md:grid md:grid-cols-[minmax(0,2fr)_minmax(7rem,0.8fr)_repeat(3,minmax(0,0.9fr))_minmax(0,1.2fr)_minmax(6.5rem,auto)] md:items-center md:gap-3";
```

Headings in `PolicyTable`: `["Agent", "Status", "Daily", "Per-pay", "Review", "Meta"]` (action column unlabeled or " ").

- [ ] **Step 2: Simplify `PolicyTable`**

Remove cards branch and `PolicyView` import. Always render `ListHeader` + `PolicyRow` list. Aria label: `"Budgets by agent"`. Skeleton: row skeletons only.

- [ ] **Step 3: Strip ViewSwitch from `PolicyToolbar`**

Remove `view`, `onViewChange`, `VIEWS`, `ViewSwitch`, `CategoryIcon`, `ListIcon`. Keep search, filters, sort.

- [ ] **Step 4: Typecheck the policies feature**

Run: `npm run typecheck`

Expected: errors only where `PoliciesPage` still passes `view` (fixed in Task 3) — or fix call sites now if faster.

- [ ] **Step 5: Commit**

```bash
git add src/features/policies/PolicyRow.tsx src/features/policies/PolicyTable.tsx src/features/policies/PolicyToolbar.tsx
git commit -m "feat(policies): Budgets spreadsheet row and table"
```

---

### Task 3: PoliciesPage copy + wire spreadsheet-only + delete view/tiles

**Files:**
- Modify: `src/features/policies/PoliciesPage.tsx`
- Delete: `src/features/policies/PolicyTile.tsx`
- Delete: `src/features/policies/policyView.ts`
- Delete: `src/features/policies/usePolicyView.ts`
- Delete: `src/features/policies/policyView.test.ts`
- Modify: `DESIGN.md` (Budgets section)

**Interfaces:**
- Consumes: `PolicyTable` without `view`
- Keeps: `?agent=` deep link + `PolicyModal` behavior unchanged

- [ ] **Step 1: Remove view state from `PoliciesPage`**

Delete `usePolicyView` import/usage. `PolicyToolbar` without view props. `PolicyTable` / skeleton without `view`.

- [ ] **Step 2: Rename product copy to Budgets**

Update at least:

- `PageHeader` title → `Budgets`
- Description → fleet limits scan (not “another agent list”)
- Empty: “Budgets belong to an agent…”
- Pagination label → `Budgets pages`
- Loaded SR message → `Budgets loaded…`
- Attention “Your move” copy may keep “need spending rules” (domain language) or say “need budgets” — prefer **need spending rules** for consistency with Agents attention copy

- [ ] **Step 3: Delete Cards/List leftovers**

Delete `PolicyTile.tsx`, `policyView.ts`, `usePolicyView.ts`, `policyView.test.ts`. Grep for imports and clear.

Leave `PolicyDrawer.tsx` only if still unused by routes; if unused, delete in this task too (grep first). Keep `PolicyCard` — used by `PolicyModal`.

- [ ] **Step 4: Update `DESIGN.md`**

Replace the `## Spending rules` section with `## Budgets`: spreadsheet-only, nav label Budgets, URL `/policies`, shared `PolicyModal`, no Cards/List / ViewSwitch on this page.

- [ ] **Step 5: Verify**

Run:

```bash
npm run typecheck
npm test
```

Expected: typecheck clean; all tests pass (policyView tests gone).

- [ ] **Step 6: Commit**

```bash
git add -A src/features/policies DESIGN.md
git commit -m "feat(policies): Budgets page copy and drop cards/list view"
```

---

### Task 4: `buildAgentPolicy` helper (Agents → modal)

**Files:**
- Create: `src/features/policies/buildAgentPolicy.ts`
- Create: `src/features/policies/buildAgentPolicy.test.ts`

**Interfaces:**
- Consumes: `Agent` from `features/agents/types`, `RulesState` from `agentRules`, `emptyAgentPolicy` / types from policies
- Produces:

```ts
export function buildAgentPolicy(
  agent: Pick<Agent, "id" | "name" | "status">,
  rules: RulesState | undefined,
): AgentPolicy | null
```

- Returns `null` when `rules` is `undefined` or `kind === "loading"` (modal must not open on unknown).
- `failed` → still return a placeholder policy (version 0) so modal can show retry; caller passes load failure separately **or** treat failed as open-with-retry only from Budgets. Simpler rule: **`null` for loading/undefined; for `none`/`set`/`failed` return AgentPolicy** using `emptyAgentPolicy(agent)` then overlay version when `set`.

Concrete behavior:

```ts
import { emptyAgentPolicy } from "./mapApiPolicy";
import type { RulesState } from "@/features/agents/agentRules";
import type { Agent } from "@/features/agents/types";
import type { AgentPolicy } from "./types";

export function buildAgentPolicy(
  agent: Pick<Agent, "id" | "name" | "status">,
  rules: RulesState | undefined,
): AgentPolicy | null {
  if (!rules || rules.kind === "loading") return null;
  const base = emptyAgentPolicy({ id: agent.id, name: agent.name, status: agent.status });
  if (rules.kind !== "set") return base;
  return {
    ...base,
    versions: [
      {
        ...base.versions[0],
        version: rules.version,
        status: "ACTIVE",
        rules: rules.rules,
      },
    ],
  };
}
```

Adjust field names to match real `emptyAgentPolicy` signature (read `mapApiPolicy.ts` before coding).

- [ ] **Step 1: Write failing tests**

```ts
it("returns null while rules are unknown or loading", () => {
  assert.equal(buildAgentPolicy(agent, undefined), null);
  assert.equal(buildAgentPolicy(agent, { kind: "loading" }), null);
});

it("returns version 0 placeholder when rules are none", () => {
  const policy = buildAgentPolicy(agent, { kind: "none" });
  assert.ok(policy);
  assert.equal(policy.versions[0].version, 0);
});

it("copies version and rules when set", () => {
  const policy = buildAgentPolicy(agent, { kind: "set", version: 2, rules: sampleRules });
  assert.equal(policy?.versions[0].version, 2);
  assert.equal(policy?.versions[0].rules.dailyBudget, sampleRules.dailyBudget);
});
```

- [ ] **Step 2: Run tests — expect FAIL**

Run: `npx tsx --test src/features/policies/buildAgentPolicy.test.ts`

- [ ] **Step 3: Implement helper**

- [ ] **Step 4: Run tests — expect PASS**

- [ ] **Step 5: Commit**

```bash
git add src/features/policies/buildAgentPolicy.ts src/features/policies/buildAgentPolicy.test.ts
git commit -m "feat(policies): build AgentPolicy from agent rules state"
```

---

### Task 5: `PolicyModalHost` shared publish/open wiring

**Files:**
- Create: `src/features/policies/PolicyModalHost.tsx`
- Modify: `src/features/policies/PoliciesPage.tsx` (optional thin later; can wait until Task 6 if riskier — **do** extract publish helpers Agents need)

**Interfaces:**
- Produces a client component:

```ts
type PolicyModalHostProps = {
  workspaceId: string;
  role: SessionRole;
  policy: AgentPolicy | null;
  /** Row load failure for this agent, if any */
  state?: RowState;
  open: boolean;
  editing: boolean;
  onEditingChange: (editing: boolean) => void;
  onClose: () => void;
  onPublished: (policy: AgentPolicy) => void;
  onRetry: () => void;
  /** Optional: latest API rules for merge on publish */
  basedOn?: ApiPolicyRules | null;
};
```

Host owns: draft, baseline, errors, busy, feedback, `validate`, `publish` (copy logic from `PoliciesPage.publish` / `startEdit`), renders `PolicyModal`.

Keep `PoliciesPage` working: either switch it to Host in this task, or duplicate minimally and switch in a follow-up step inside this task. Prefer **PoliciesPage uses Host** so there is one publish path.

- [ ] **Step 1: Extract Host with behavior copied from PoliciesPage**

Move startEdit / validate / publish / settle / feedback into Host. PoliciesPage passes `openPolicy`, `rowLoad[id]`, callbacks to update its `policies` / `apiRulesByAgent` on success (via `onPublished`).

- [ ] **Step 2: Manual sanity on `/policies`**

`npm run dev` → open Budgets → View / Set rules / publish demo still works; `?agent=` still opens edit for no-rules agents.

- [ ] **Step 3: Typecheck**

Run: `npm run typecheck`

Expected: PASS

- [ ] **Step 4: Commit**

```bash
git add src/features/policies/PolicyModalHost.tsx src/features/policies/PoliciesPage.tsx
git commit -m "refactor(policies): shared PolicyModalHost for publish wiring"
```

---

### Task 6: Agents in-place Set rules / View rules

**Files:**
- Modify: `src/features/agents/agentItem.tsx`
- Modify: `src/features/agents/AgentRow.tsx`
- Modify: `src/features/agents/AgentTile.tsx`
- Modify: `src/features/agents/AgentsPage.tsx`
- Leave: `AttentionSpotlight.tsx` on `rulesHref` (spec: spotlight → Budgets)
- Leave: `AgentSetup.tsx` / `AgentRulesCard.tsx` on `rulesHref` unless trivial to switch later (YAGNI: list CTAs only this task)

**Interfaces:**
- Extends `AgentItemProps`:

```ts
/** When set, primary rules CTAs open the in-page modal instead of navigating. */
onOpenRules?: (agentId: string, trigger: HTMLElement, options?: { edit: boolean }) => void;
```

- AgentsPage state: `rulesModalAgentId: string | null`, `rulesEditing: boolean`, trigger ref for focus return if Host/Modal already handles it.

- [ ] **Step 1: Wire list CTAs**

In `AgentRow` / `AgentTile` MissingRules (and View-equivalent if present): if `onOpenRules` and `canWriteRules` (for Set) or `canWriteRules || rules.kind === "set"` (for View — viewers with `policies:read` only: open view when rules exist). Match Budgets gates: Set rules only when write + no rules + not revoked; View when rules exist or read-only.

Use `<Button>` + `onOpenRules(agent.id, event.currentTarget, { edit: true })` instead of `ButtonLink` when callback present.

- [ ] **Step 2: AgentsPage hosts modal**

```tsx
const policy = rulesModalAgentId
  ? buildAgentPolicy(
      agents.find((a) => a.id === rulesModalAgentId)!,
      rules[rulesModalAgentId],
    )
  : null;

{policy ? (
  <PolicyModalHost
    workspaceId={workspaceId}
    role={role}
    policy={policy}
    open
    editing={rulesEditing}
    onEditingChange={setRulesEditing}
    onClose={() => setRulesModalAgentId(null)}
    onPublished={(next) => {
      setRules((current) => ({
        ...current,
        [next.agentId]: rulesStateFrom(next),
      }));
    }}
    onRetry={() => retryRules(policy.agentId)}
  />
) : null}
```

Fix types/`open` prop to match Host API from Task 5. On publish success, update `rules` via `rulesStateFrom`.

- [ ] **Step 3: Post-create success**

Replace primary `ButtonLink` “Set spending rules” with a Button that sets `rulesModalAgentId` + `rulesEditing` when `canWriteRules`. Optional secondary text link via `rulesHref` is fine but not required.

- [ ] **Step 4: Verify**

Run: `npm run typecheck && npm test`

Manual: Agents → Set rules opens modal without route change; publish updates row summary; Attention “Set spending rules” still goes to `/policies?agent=`.

- [ ] **Step 5: Commit**

```bash
git add src/features/agents src/features/policies/PolicyModalHost.tsx
git commit -m "feat(agents): open spending rules modal in place from list"
```

---

### Task 7: Final verification + copy sweep

**Files:**
- Grep-driven touch-ups only

- [ ] **Step 1: Grep leftovers**

```bash
rg "Spending rules" src DESIGN.md docs/specs/2026-12-01-agents-budgets-combine-design.md
rg "PolicyTile|usePolicyView|policyView" src
```

Nav/page title must say Budgets. Domain phrases like “spending rules” in attention/help copy may remain. No dead imports.

- [ ] **Step 2: Full check**

```bash
npm run typecheck
npm test
npm run lint
```

Expected: all green.

- [ ] **Step 3: Commit any sweep fixes**

```bash
git add -A
git commit -m "chore: Budgets combine copy and import sweep"
```

(Skip empty commit if clean.)

---

## Spec coverage check

| Spec requirement | Task |
| --- | --- |
| Nav Budgets, href `/policies` | 1 |
| Spreadsheet-only Budgets page | 2–3 |
| Columns + toolbar without Cards/List | 2–3 |
| Deep link `?agent=` unchanged | 3 (preserve), 5 |
| Agents primary CTA → in-place modal | 6 |
| `rulesHref` / spotlight → Budgets | 6 (leave spotlight) |
| Shared PolicyModal / no duplicate domain rules | 5–6 |
| Delete PolicyTile / view preference | 3 |
| DESIGN.md | 3 |
| Tests + typecheck | 1, 4, 7 |

## Placeholder / consistency self-review

- No TBD steps; Host prop names in Task 6 must match Task 5 — implementers should treat Task 5’s exported props as source of truth and adjust Task 6 snippet if Host uses `policy={null}` to mean closed instead of a separate `open` flag.
- `emptyAgentPolicy` signature must be read from `mapApiPolicy.ts` at implementation time.
- `PolicyDrawer` deletion only if unused.
