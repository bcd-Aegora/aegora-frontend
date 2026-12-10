# Remove demo-data toggles from live workspaces — Implementation Plan

> **For agentic workers:** Steps use checkbox (`- [ ]`) syntax. Execute task by task; run each task's tests before moving on.

**Goal:** On a configured API, Approvals, Service catalog, Payments and Audit show only API data. The four "Try demo … (no backend)" buttons are removed, and empty pages teach through a real test payment.

**Architecture:** Sample data is chosen only by `api.isConfigured()`. A small shared module removes the old saved-mode keys from `localStorage`. A role-gated `TestPaymentLink` links to `/preflight`. A source guard test stops the toggles coming back.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript, `node:test` via `tsx --test` (`*.test.ts`, no JSX in tests; use `createElement` + `renderToStaticMarkup`).

**Spec:** `docs/specs/2026-12-10-remove-live-demo-toggles-design.md`

## Global Constraints

- Rule: on a configured API, every page shows only API data. Sample data depends only on `api.isConfigured()`.
- No backend, API, schema or route changes. `/preflight` stays an unlisted protected route.
- "Send a test payment →" shows only for roles with `WorkspacePermissions.PREFLIGHT_RUN`.
- A failed load still shows the error panel, never an empty state.
- No-API demo mode keeps its sample data, "Illustrative demo data" labels, the Approvals "Reset demo queue" button and the Audit notice.
- Copy is exactly as in the spec's Empty states table.
- No commits unless the user asks. Each task ends with a diff review instead.

Old keys to clean up:
- `aegora:approvals:mode-v1:<workspaceId>` (Approvals)
- `aegora.demoCatalog.mode.v1:<workspaceId>` (Service catalog)
- `aegora-f17-demo-view` (Payments and Audit)

---

### Task 1: Legacy demo-mode cleanup helper

**Files:**
- Create: `src/features/dashboard/legacyDemoMode.ts`
- Test: `src/features/dashboard/legacyDemoMode.test.ts`

**Interfaces:**
- Produces: `legacyDemoModeKeys(workspaceId: string): string[]` and `forgetLegacyDemoModes(workspaceId: string, storage?: Pick<Storage, "removeItem"> | null): void`

- [ ] **Step 1: Write the failing test**

```ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { forgetLegacyDemoModes, legacyDemoModeKeys } from "./legacyDemoMode";

function fakeStorage(initial: Record<string, string>) {
  const data = new Map(Object.entries(initial));
  return { data, removeItem: (key: string) => void data.delete(key) };
}

test("lists every saved demo-mode key the console used", () => {
  assert.deepEqual(legacyDemoModeKeys("ws_1"), [
    "aegora:approvals:mode-v1:ws_1",
    "aegora.demoCatalog.mode.v1:ws_1",
    "aegora-f17-demo-view",
  ]);
});

test("removes saved demo modes but keeps saved sample data", () => {
  const storage = fakeStorage({
    "aegora:approvals:mode-v1:ws_1": "demo",
    "aegora.demoCatalog.mode.v1:ws_1": "demo",
    "aegora-f17-demo-view": "demo",
    "aegora.demoCatalog.v1:ws_1": "{\"providers\":[],\"services\":[]}",
  });
  forgetLegacyDemoModes("ws_1", storage);
  assert.deepEqual([...storage.data.keys()], ["aegora.demoCatalog.v1:ws_1"]);
});

test("never throws when storage is missing or refuses", () => {
  assert.doesNotThrow(() => forgetLegacyDemoModes("ws_1", null));
  assert.doesNotThrow(() =>
    forgetLegacyDemoModes("ws_1", { removeItem: () => { throw new Error("denied"); } }),
  );
});
```

- [ ] **Step 2: Run it and see it fail**

Run: `npx tsx --test src/features/dashboard/legacyDemoMode.test.ts`
Expected: FAIL, cannot find module `./legacyDemoMode`.

- [ ] **Step 3: Implement**

```ts
/**
 * The console once let a live workspace switch to browser-only sample data and remembered that
 * choice. Live workspaces now always show API data, so these saved choices are deleted on sight.
 * Saved sample data itself is kept: it is still used when no API is configured.
 */
export function legacyDemoModeKeys(workspaceId: string): string[] {
  return [
    `aegora:approvals:mode-v1:${workspaceId}`,
    `aegora.demoCatalog.mode.v1:${workspaceId}`,
    "aegora-f17-demo-view",
  ];
}

function browserStorage(): Pick<Storage, "removeItem"> | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

export function forgetLegacyDemoModes(
  workspaceId: string,
  storage: Pick<Storage, "removeItem"> | null = browserStorage(),
): void {
  if (!storage) return;
  for (const key of legacyDemoModeKeys(workspaceId)) {
    try {
      storage.removeItem(key);
    } catch {
      // Storage can be disabled. Nothing reads these keys any more, so leaving one is harmless.
    }
  }
}
```

- [ ] **Step 4: Run it and see it pass**

Run: `npx tsx --test src/features/dashboard/legacyDemoMode.test.ts`
Expected: 3 pass.

- [ ] **Step 5: Review** `git diff --stat` (no commit).

---

### Task 2: `TestPaymentLink`

**Files:**
- Create: `src/features/dashboard/TestPaymentLink.tsx`
- Test: `src/features/dashboard/TestPaymentLink.test.ts`

**Interfaces:**
- Consumes: `can`, `WorkspacePermissions` from `@/lib/auth/permissions`; `ButtonLink` from `@/components/ui`
- Produces: `TestPaymentLink({ role }: { role: SessionRole }): JSX.Element | null`

- [ ] **Step 1: Write the failing test**

```ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { can, WorkspacePermissions } from "@/lib/auth/permissions";
import { TestPaymentLink } from "./TestPaymentLink";

test("links roles that can run test payments to the guided test payment", () => {
  assert.equal(can("owner", WorkspacePermissions.PREFLIGHT_RUN), true);
  const html = renderToStaticMarkup(createElement(TestPaymentLink, { role: "owner" }));
  assert.match(html, /href="\/preflight"/);
  assert.match(html, /Send a test payment/);
});

test("renders nothing for roles that cannot run test payments", () => {
  assert.equal(can("reviewer", WorkspacePermissions.PREFLIGHT_RUN), false);
  const html = renderToStaticMarkup(createElement(TestPaymentLink, { role: "reviewer" }));
  assert.equal(html, "");
});
```

If `can("reviewer", PREFLIGHT_RUN)` is true in `permissions.ts`, use a role from `ROLE_PERMISSIONS` without `PREFLIGHT_RUN` instead. Do not change permissions.

- [ ] **Step 2: Run it and see it fail**

Run: `npx tsx --test src/features/dashboard/TestPaymentLink.test.ts`
Expected: FAIL, cannot find module `./TestPaymentLink`.

- [ ] **Step 3: Implement**

```tsx
import { ButtonLink } from "@/components/ui";
import { can, WorkspacePermissions } from "@/lib/auth/permissions";
import type { SessionRole } from "@/lib/auth/types";

/**
 * Empty pages teach with a real test payment on the test network, not browser-only sample data.
 * Shown only to roles that may run one. The API still enforces the permission.
 */
export function TestPaymentLink({ role }: { role: SessionRole }) {
  if (!can(role, WorkspacePermissions.PREFLIGHT_RUN)) return null;
  return (
    <ButtonLink href="/preflight" variant="secondary">
      Send a test payment →
    </ButtonLink>
  );
}
```

- [ ] **Step 4: Run it and see it pass**

Run: `npx tsx --test src/features/dashboard/TestPaymentLink.test.ts`
Expected: 2 pass.

- [ ] **Step 5: Review** `git diff --stat` (no commit).

---

### Task 3: Guard test, then Approvals

**Files:**
- Create: `src/features/dashboard/noLiveDemoToggle.test.ts`
- Modify: `src/features/approvals/ApprovalsPage.tsx`

**Interfaces:**
- Consumes: `forgetLegacyDemoModes` (Task 1), `TestPaymentLink` (Task 2)

- [ ] **Step 1: Write the guard test**

```ts
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

// Live workspaces must never be switchable to browser-only sample data (spec 2026-12-10).
const PAGES = [
  "src/features/approvals/ApprovalsPage.tsx",
];

const FORBIDDEN = [/Try demo/, /useF17DemoView/, /mode-v1/, /demoModeKey/, /switchDemoMode|switchCatalogMode/];

for (const page of PAGES) {
  test(`${page} cannot switch a live workspace to sample data`, () => {
    const source = readFileSync(join(process.cwd(), page), "utf8");
    for (const pattern of FORBIDDEN) assert.doesNotMatch(source, pattern);
  });
}
```

- [ ] **Step 2: Run it and see it fail**

Run: `npx tsx --test src/features/dashboard/noLiveDemoToggle.test.ts`
Expected: FAIL on `Try demo`.

- [ ] **Step 3: Edit `ApprovalsPage.tsx`**

1. Add imports:
   ```ts
   import { forgetLegacyDemoModes } from "@/features/dashboard/legacyDemoMode";
   import { TestPaymentLink } from "@/features/dashboard/TestPaymentLink";
   ```
2. Replace
   ```ts
   const [demoMode, setDemoMode] = useState(!live);
   const isDemo = demoMode || !live;
   const demoKey = demoApprovalsKey(workspaceId);
   const modeKey = `aegora:approvals:mode-v1:${workspaceId}`;
   ```
   with
   ```ts
   // Sample requests only when no API is configured. A live workspace always shows its real queue.
   const isDemo = !live;
   const demoKey = demoApprovalsKey(workspaceId);
   ```
3. In the hydrate effect, delete the `try { … getItem(modeKey) … } catch {}` block and its comment. Add `forgetLegacyDemoModes(workspaceId);` after `setDemoApprovals(...)`. Change the deps to `[demoKey, workspaceId]`.
4. Delete the whole `switchDemoMode` function.
5. In the toolbar `div`, delete:
   ```tsx
   {live ? (
     <Button variant="secondary" onClick={switchDemoMode}>
       {isDemo ? "Return to live approvals" : "Try demo approvals (no backend)"}
     </Button>
   ) : null}
   ```
   Keep "Reset demo queue" and the "Sample requests only…" line (both only when `isDemo`).
6. Replace the "Queue is clear" paragraph with:
   ```tsx
   <p className="max-w-sm text-sm leading-relaxed text-brand-muted">
     When a spending rule sends a payment to a person, it waits here until someone approves or rejects it.
     {live ? " To see how a review works, send a test payment that needs one." : null}
   </p>
   {live ? <TestPaymentLink role={role} /> : null}
   ```

- [ ] **Step 4: Run the checks**

Run: `npx tsx --test src/features/dashboard/noLiveDemoToggle.test.ts src/features/approvals/*.test.ts && npx tsc --noEmit && npx eslint src/features/approvals src/features/dashboard`
Expected: all pass, no unused-variable errors.

- [ ] **Step 5: Review** `git diff src/features/approvals` (no commit).

---

### Task 4: Service catalog

**Files:**
- Modify: `src/features/providers/ServicesPage.tsx`
- Modify: `src/features/dashboard/noLiveDemoToggle.test.ts` (add `"src/features/providers/ServicesPage.tsx"` to `PAGES`)

- [ ] **Step 1: Add the page to `PAGES`.** Run the guard test. Expected: FAIL on `Try demo`.

- [ ] **Step 2: Edit `ServicesPage.tsx`**

1. Import `forgetLegacyDemoModes` from `@/features/dashboard/legacyDemoMode`.
2. Delete the `demoModeKey` constant (line 57).
3. Replace
   ```ts
   const [demoCatalog, setDemoCatalog] = useState(!api.isConfigured());
   const [storageReady, setStorageReady] = useState(false);
   const live = api.isConfigured() && !demoCatalog;
   ```
   with
   ```ts
   // Sample catalog only when no API is configured. A live workspace always shows its real catalog.
   const live = api.isConfigured();
   const [storageReady, setStorageReady] = useState(false);
   ```
4. In the restore effect, replace the `storedMode` block and `showDemo` line with `const showDemo = !api.isConfigured();`, delete `setDemoCatalog(showDemo);`, and add `forgetLegacyDemoModes(workspaceId);`.
5. Delete the effect that writes `demoModeKey(...)`.
6. Delete `switchCatalogMode` and the `{api.isConfigured() ? (<Button … switchCatalogMode>…) : null}` block.
7. Change the live empty description to `"Agents can only pay services listed here. Add the providers you trust, with the price, asset and network."` Keep the no-API text and the register action.
8. Fix any remaining `demoCatalog` references by using `!live`.

- [ ] **Step 3: Run the checks**

Run: `npx tsx --test src/features/dashboard/noLiveDemoToggle.test.ts src/features/providers/*.test.ts && npx tsc --noEmit && npx eslint src/features/providers`
Expected: all pass.

- [ ] **Step 4: Review** `git diff src/features/providers` (no commit).

---

### Task 5: Payments and Audit, and delete the shared hook

**Files:**
- Modify: `src/features/transactions/TransactionsPage.tsx`, `src/features/trust/TrustPage.tsx`
- Modify: `src/app/(dashboard)/transactions/page.tsx`, `src/app/(dashboard)/trust/page.tsx` (pass `role`)
- Delete: `src/features/transactions/demoViewPreference.ts`
- Modify: `src/features/dashboard/noLiveDemoToggle.test.ts` (add both pages, plus a test that the hook file is gone)

- [ ] **Step 1: Extend the guard test**

Add `"src/features/transactions/TransactionsPage.tsx"` and `"src/features/trust/TrustPage.tsx"` to `PAGES`, and append:

```ts
import { existsSync } from "node:fs";

test("the saved demo-view preference hook is gone", () => {
  assert.equal(existsSync(join(process.cwd(), "src/features/transactions/demoViewPreference.ts")), false);
});
```

(Merge the import into the existing `node:fs` import.) Run it. Expected: FAIL.

- [ ] **Step 2: Edit `TransactionsPage.tsx`**

1. Remove the `useF17DemoView` import. Import `forgetLegacyDemoModes`, `TestPaymentLink`, and `type SessionRole` from `@/lib/auth/types`.
2. Add the prop `role = "owner"` typed `role?: SessionRole`.
3. Replace the hook call and the `live` line with:
   ```ts
   // Sample payments only when no API is configured. A live workspace always shows its real ledger.
   const live = configured;
   useEffect(() => {
     forgetLegacyDemoModes(workspaceId);
   }, [workspaceId]);
   ```
4. Delete `changeMode`.
5. Remove `modeReady`: delete `if (!modeReady) return;`, drop it from that effect's deps, and drop `modeReady &&` from `linkMissing`.
6. Delete the `{configured && modeReady ? (… Try demo payments …) : null}` block.
7. In the empty state, set the live description to `"Every payment an agent asks for is recorded here with its decision (allowed, held for review or blocked) and whether it settled."` and the action to `filtered ? <existing Clear button> : live ? <TestPaymentLink role={role} /> : undefined`.

- [ ] **Step 3: Edit `TrustPage.tsx`**

1. Same imports. Change the signature to `TrustPage({ workspaceId = "ws_demo", role = "owner" }: { workspaceId?: string; role?: SessionRole })`.
2. Replace the hook call and the `live` line with the same `const live = configured;` + `forgetLegacyDemoModes` effect.
3. Delete `changeMode`. Remove `if (!modeReady) return;` and drop `modeReady` from deps.
4. Delete the `{configured && modeReady ? (… Try demo audit …) : null}` block. Keep the `{!live ? <Notice …Illustrative audit records…/> : null}` notice.
5. Risk empty state: description `"Blocks, held payments and incidents appear here as they happen."`
6. Receipts empty state: description `"Each settled payment leaves a receipt you can check. Settle a test payment to create the first one."` and `action={live ? <TestPaymentLink role={role} /> : undefined}`.

- [ ] **Step 4: Pass the role from the routes**

- `transactions/page.tsx`: add `role={session?.role ?? "owner"}` to `<TransactionsPage …>`.
- `trust/page.tsx`: `return <TrustPage workspaceId={session?.workspaceId ?? "ws_demo"} role={session?.role ?? "owner"} />;`

- [ ] **Step 5: Delete the hook** `src/features/transactions/demoViewPreference.ts`.

- [ ] **Step 6: Run the checks**

Run: `npx tsx --test src/features/dashboard/noLiveDemoToggle.test.ts src/features/transactions/*.test.ts && npx tsc --noEmit && npx eslint src/features src/app`
Expected: all pass.

- [ ] **Step 7: Review** `git diff` (no commit).

---

### Task 6: Full verification

- [ ] `npm test`: all pass, and the count grows by the new tests.
- [ ] `npm run typecheck`, `npm run lint`, `npm run build`: clean. Restore `tsconfig.tsbuildinfo` if the build changed it.
- [ ] `git diff --check`: no whitespace errors.
- [ ] In the Approvals diff, the failed-load branch (`queueFailure && !queueLoading && waiting.length === 0 ? null : …`) is unchanged, so a failed load never shows "Queue is clear".
- [ ] Browser, signed in on QuantFin (empty, Owner): Approvals, Service catalog, Payments and Audit show the new empty states, with no "Try demo" button. "Send a test payment →" opens `/preflight`.
- [ ] Browser, with `localStorage["aegora-f17-demo-view"] = "demo"` set beforehand: Payments still shows live data, and the key is gone after load.
