# Reliability in the Service Catalog Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Show provider reliability in the Service catalog drawer, and turn "Trust & audit" into a pure "Audit" page.

**Architecture:** Pure helpers in `features/providers/reliability.ts` (join, wording, bar width) carry the testable logic. A thin `ProviderReliabilityBlock` renders it inside `ServiceDrawer`. `Service` gets an optional `reliability` field that is filled in demo mode only; live mode leaves it empty, so the browser never invents metrics. Then the Trust page, nav, palette keywords and the Overview link are updated.

**Tech Stack:** Next.js (App Router, read `node_modules/next/dist/docs/` before touching routes/metadata), React 19, TypeScript, Tailwind, `node:test` via `tsx`.

**Spec:** `docs/specs/2026-11-12-reliability-in-catalog-design.md`

## Global Constraints

- Tests are `src/**/*.test.ts` run with `node:test` (`npm test`). There is no DOM renderer; do not add one.
- Do not recreate backend financial rules in the browser; reliability is display-only.
- Live mode must never show invented reliability numbers: `reliability` stays `undefined` there.
- The route stays `/trust` (proxy matcher in `src/proxy.ts` unchanged). Only labels change.
- Provider studio (`ProviderPage.tsx`) is not touched.
- Commit messages must NOT include any `Co-Authored-By` line.
- Every data-driven view considers loading, empty, success, validation, permission and dependency states; this block is read-only, so only empty and success apply.

---

### Task 1: Reliability helpers and `Service.reliability`

**Files:**
- Create: `src/features/providers/reliability.ts`
- Create: `src/features/providers/reliability.test.ts`
- Modify: `src/features/providers/types.ts` (add field to `Service`)
- Modify: `src/features/providers/mockProviders.ts` (export `DEMO_SERVICES`)
- Modify: `src/features/providers/ServicesPage.tsx:10,41`

**Interfaces:**
- Produces:
  - `attachReliability(services: readonly Service[], reliability: readonly ProviderReliability[]): Service[]`
  - `hasHistory(reliability: ProviderReliability | undefined): reliability is ProviderReliability` (true only when `paidRequests > 0`)
  - `describeIncidents(count: number): string`
  - `successBarWidth(rate: string): number` (0 to 100)
  - `Service.reliability?: ProviderReliability`
  - `DEMO_SERVICES: Service[]` exported from `mockProviders.ts`

- [ ] **Step 1: Write the failing test**

Create `src/features/providers/reliability.test.ts`:

```ts
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { mapCatalogToServices } from "./mapCatalog";
import { attachReliability, describeIncidents, hasHistory, successBarWidth } from "./reliability";
import type { ProviderReliability, Service } from "./types";

const service = (id: string, providerName: string): Service => ({
  id,
  providerName,
  verification: "VERIFIED",
  name: id,
  category: "Data",
  endpoint: "https://example.test",
  price: "1.00",
  asset: "USDC",
  network: "Base Sepolia",
  health: "HEALTHY",
  successRate: "99.0%",
  allowed: true,
  coveredByPolicy: true,
});

const acme: ProviderReliability = {
  providerName: "Acme Data",
  verification: "VERIFIED",
  health: "HEALTHY",
  successRate: "99.4%",
  medianResponse: "320 ms",
  paidRequests: 182,
  incidents: 0,
  lastChecked: "2026-11-04T10:00:00.000Z",
};

describe("attachReliability", () => {
  it("attaches the matching provider's reliability to every one of its services", () => {
    const rows = attachReliability([service("a", "Acme Data"), service("b", "Acme Data")], [acme]);
    assert.equal(rows[0]?.reliability, acme);
    assert.equal(rows[1]?.reliability, acme);
  });

  it("leaves reliability undefined for an unknown provider and does not mutate the input", () => {
    const input = [service("x", "Nobody")];
    const rows = attachReliability(input, [acme]);
    assert.equal(rows[0]?.reliability, undefined);
    assert.equal("reliability" in input[0]!, false);
  });

  it("is never set on live-mapped catalog rows", () => {
    const rows = mapCatalogToServices(
      [
        {
          id: "p1",
          workspaceId: "ws",
          name: "Acme Data",
          status: "ACTIVE",
          verified: true,
          createdAt: "2026-01-01T00:00:00.000Z",
          updatedAt: "2026-01-01T00:00:00.000Z",
        },
      ],
      [
        {
          id: "s1",
          workspaceId: "ws",
          providerId: "p1",
          externalKey: "prov_demo",
          name: "Market snapshot",
          payTo: "0x00000000000000000000000000000000000000a1",
          network: "eip155:84532",
          category: "data",
          status: "ACTIVE",
          createdAt: "2026-01-01T00:00:00.000Z",
          updatedAt: "2026-01-01T00:00:00.000Z",
        },
      ],
    );
    assert.equal(rows[0]?.reliability, undefined);
  });
});

describe("hasHistory", () => {
  it("is false when there is no reliability record", () => {
    assert.equal(hasHistory(undefined), false);
  });
  it("is false for a provider that has never been paid", () => {
    assert.equal(hasHistory({ ...acme, paidRequests: 0 }), false);
  });
  it("is true once the provider has been paid at least once", () => {
    assert.equal(hasHistory(acme), true);
  });
});

describe("describeIncidents", () => {
  it("uses plain wording for zero, one and many", () => {
    assert.equal(describeIncidents(0), "No incidents recorded.");
    assert.equal(describeIncidents(1), "1 incident recorded.");
    assert.equal(describeIncidents(3), "3 incidents recorded.");
  });
});

describe("successBarWidth", () => {
  it("parses a percentage", () => {
    assert.equal(successBarWidth("99.4%"), 99.4);
  });
  it("clamps to 0-100", () => {
    assert.equal(successBarWidth("140%"), 100);
    assert.equal(successBarWidth("-5%"), 0);
  });
  it("is 0 when the rate is not a number", () => {
    assert.equal(successBarWidth("—"), 0);
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx tsx --test src/features/providers/reliability.test.ts`
Expected: FAIL (cannot find module `./reliability`).

- [ ] **Step 3: Implement the helpers**

Create `src/features/providers/reliability.ts`:

```ts
import type { ProviderReliability, Service } from "./types";

/**
 * Demo only: attach each provider's reliability record to its services.
 * Providers with no record get `undefined`. Live catalog rows never go through this,
 * because the API has no metrics yet and the browser must not invent them.
 */
export function attachReliability(
  services: readonly Service[],
  reliability: readonly ProviderReliability[],
): Service[] {
  const byProvider = new Map(reliability.map((record) => [record.providerName, record]));
  return services.map((service) => {
    const match = byProvider.get(service.providerName);
    return match ? { ...service, reliability: match } : service;
  });
}

/** A record with `paidRequests` of 0 has nothing to report yet, so it counts as no history. */
export function hasHistory(reliability: ProviderReliability | undefined): reliability is ProviderReliability {
  return reliability !== undefined && reliability.paidRequests > 0;
}

export function describeIncidents(count: number): string {
  if (count === 0) return "No incidents recorded.";
  return `${count} incident${count === 1 ? "" : "s"} recorded.`;
}

/** Bar fill for a success-rate string such as "99.4%". Anything unparseable is 0. */
export function successBarWidth(rate: string): number {
  const value = Number.parseFloat(rate);
  return Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 0;
}
```

In `src/features/providers/types.ts`, add the field at the end of `Service` (after `apiStatus`):

```ts
  /** Provider-level reliability. Demo data only; undefined for live catalog rows until the API supplies metrics. */
  reliability?: ProviderReliability;
```

`ProviderReliability` is declared later in the same file; a type reference to it from above is fine.

In `src/features/providers/mockProviders.ts`, add the import and export at the end of the file:

```ts
import { attachReliability } from "./reliability";
```

(place it with the existing import at line 1), and append:

```ts
/** Demo catalog rows with provider reliability attached. */
export const DEMO_SERVICES: Service[] = attachReliability(INITIAL_SERVICES, PROVIDER_RELIABILITY);
```

In `src/features/providers/ServicesPage.tsx`, change the import at line 10 to
`import { DEMO_SERVICES } from "./mockProviders";` and line 41 to
`const [services, setServices] = useState<Service[]>(live ? [] : DEMO_SERVICES);`.
(`INITIAL_SERVICES` stays exported for `OverviewPage` and `ProviderPage`.)

- [ ] **Step 4: Run tests and typecheck**

Run: `npx tsx --test src/features/providers/reliability.test.ts && npm run typecheck`
Expected: all tests PASS, typecheck clean.

- [ ] **Step 5: Commit**

```bash
git add src/features/providers/reliability.ts src/features/providers/reliability.test.ts src/features/providers/types.ts src/features/providers/mockProviders.ts src/features/providers/ServicesPage.tsx
git commit -m "feat(catalog): attach provider reliability to demo services"
```

---

### Task 2: Reliability block in the service drawer

**Files:**
- Create: `src/features/providers/ProviderReliabilityBlock.tsx`
- Modify: `src/features/providers/ServiceDrawer.tsx` (import; place block after the warnings at line 111; "Success rate" row at lines 117-119)

**Interfaces:**
- Consumes: `hasHistory`, `describeIncidents`, `successBarWidth` from `./reliability`; `Service["reliability"]`; `HEALTH_*`/`VERIFICATION_*` from `./statusStyles`; `formatUtc` from `@/lib/format`.
- Produces: `ProviderReliabilityBlock({ providerName, reliability }: { providerName: string; reliability: ProviderReliability | undefined })`.

- [ ] **Step 1: Create the component**

Create `src/features/providers/ProviderReliabilityBlock.tsx`:

```tsx
import { StatusBadge } from "@/components/ui";
import { formatUtc } from "@/lib/format";
import { describeIncidents, hasHistory, successBarWidth } from "./reliability";
import { HEALTH_LABEL, HEALTH_TONE, VERIFICATION_LABEL, VERIFICATION_TONE } from "./statusStyles";
import type { ProviderReliability } from "./types";

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-brand-muted">{label}</dt>
      <dd className="mt-0.5 font-semibold tabular-nums">{value}</dd>
    </div>
  );
}

/** Provider-level reliability for the drawer. Read-only; shows an empty state when there is no history. */
export function ProviderReliabilityBlock({
  providerName,
  reliability,
}: {
  providerName: string;
  reliability: ProviderReliability | undefined;
}) {
  return (
    <section aria-label={`${providerName} reliability`} className="space-y-3 rounded-2xl bg-brand-ice/60 p-5">
      <h3 className="font-display text-base font-semibold tracking-tight">About this provider</h3>
      {hasHistory(reliability) ? (
        <>
          <div className="flex flex-wrap gap-2">
            <StatusBadge tone={VERIFICATION_TONE[reliability.verification]}>
              {VERIFICATION_LABEL[reliability.verification]}
            </StatusBadge>
            <StatusBadge tone={HEALTH_TONE[reliability.health]}>{HEALTH_LABEL[reliability.health]}</StatusBadge>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-white" aria-hidden="true">
            <div
              className={`h-full rounded-full ${successBarWidth(reliability.successRate) >= 97 ? "bg-ok" : "bg-warn"}`}
              style={{ width: `${successBarWidth(reliability.successRate)}%` }}
            />
          </div>
          <dl className="grid grid-cols-3 gap-3 text-sm">
            <Metric label="Success" value={reliability.successRate} />
            <Metric label="Median response" value={reliability.medianResponse} />
            <Metric label="Paid requests" value={String(reliability.paidRequests)} />
          </dl>
          <p className="text-xs text-brand-muted">
            {describeIncidents(reliability.incidents)} Checked {formatUtc(reliability.lastChecked)}. Shared by every
            service from {providerName}.
          </p>
        </>
      ) : (
        <p className="text-sm text-brand-muted">
          Reliability appears here after this provider has been paid at least once.
        </p>
      )}
    </section>
  );
}
```

- [ ] **Step 2: Wire it into the drawer**

In `src/features/providers/ServiceDrawer.tsx`:

1. Add imports next to the existing ones:

```tsx
import { ProviderReliabilityBlock } from "./ProviderReliabilityBlock";
import { hasHistory } from "./reliability";
```

2. After the `reasons.length > 0 ? (...) : null}` block (ends at line 111), before `<dl className="divide-y ...">`, insert:

```tsx
          <ProviderReliabilityBlock providerName={service.providerName} reliability={service.reliability} />
```

3. Replace the Success rate row (lines 117-119) with:

```tsx
            <Detail label="Success rate">
              {hasHistory(service.reliability) ? (
                <span className="tabular-nums">{service.successRate}</span>
              ) : (
                <span className="text-brand-muted">Not measured yet</span>
              )}
            </Detail>
```

- [ ] **Step 3: Typecheck and lint**

Run: `npm run typecheck && npx eslint src/features/providers`
Expected: no errors.

- [ ] **Step 4: Check it in the browser (demo mode)**

Run the app (see the `run` skill or `npm run dev`) with no API configured, open `/services`, then:
- Open "Market snapshot": block shows Verified, Healthy, 99.4%, 320 ms, 182 paid, "No incidents recorded."
- Open "Sector brief" (Lumen): Degraded, "3 incidents recorded."
- Open "Bulk export" (Shadowfetch): empty-state sentence, and "Success rate: Not measured yet".
- Keyboard: Tab through the drawer; Escape closes it; no layout break at 375px width.

- [ ] **Step 5: Commit**

```bash
git add src/features/providers/ProviderReliabilityBlock.tsx src/features/providers/ServiceDrawer.tsx
git commit -m "feat(catalog): show provider reliability in the service drawer"
```

---

### Task 3: Turn Trust & audit into Audit and fix stale links

**Files:**
- Modify: `src/features/trust/TrustPage.tsx`
- Modify: `src/app/(dashboard)/trust/page.tsx:4`
- Modify: `src/features/dashboard/nav.ts:28`
- Create: `src/features/dashboard/nav.test.ts`
- Modify: `src/features/dashboard/CommandPalette.tsx:27-28`
- Modify: `src/features/dashboard/OverviewPage.tsx:98-104`

**Interfaces:**
- Consumes: nothing from earlier tasks (reliability now lives only in the drawer).

- [ ] **Step 1: Write the failing nav test**

Create `src/features/dashboard/nav.test.ts`:

```ts
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { DASHBOARD_NAV } from "./nav";

describe("DASHBOARD_NAV", () => {
  it("labels the /trust route 'Audit'", () => {
    assert.equal(DASHBOARD_NAV.find((item) => item.href === "/trust")?.label, "Audit");
  });
});
```

- [ ] **Step 2: Run it to verify it fails**

Run: `npx tsx --test src/features/dashboard/nav.test.ts`
Expected: FAIL (actual "Trust & audit").

- [ ] **Step 3: Rename and strip the reliability section**

`src/features/dashboard/nav.ts` line 28: change `label: "Trust & audit"` to `label: "Audit"`.

`src/app/(dashboard)/trust/page.tsx` line 4: `title: "Audit — Aegora"`.

`src/features/trust/TrustPage.tsx`:
- Remove the imports of `HEALTH_LABEL`, `HEALTH_TONE`, `VERIFICATION_LABEL`, `VERIFICATION_TONE` (lines 3-8) and `PROVIDER_RELIABILITY` (line 9).
- Change the `PageHeader` props to:

```tsx
        title="Audit"
        description={<>What the risk rules caught and the evidence kept for later (<Term id="anchored" /> records).</>}
```
  (leave `next` and `eyebrow` as they are).
- Delete the whole `<div className="space-y-3">` block that starts with `<SectionHeading title="Provider reliability" ...` and ends just before the `Risk events` block (lines 85-125).
- Delete the `Metric` function at the bottom (lines 220-227).

- [ ] **Step 4: Fix palette keywords and the Overview link**

`src/features/dashboard/CommandPalette.tsx`:
- line 27: `"/services": "services catalog providers marketplace reliability health success rate incidents",`
- line 28: `"/trust": "audit risk events evidence anchored",`

`src/features/dashboard/OverviewPage.tsx`, in the `degraded.forEach` block replace `href: "/trust",` and `cta: "See reliability",` with:

```tsx
      href: `/services?q=${encodeURIComponent(name)}`,
      cta: "Review in catalog",
```

- [ ] **Step 5: Run everything**

Run: `npm test && npm run typecheck && npm run lint`
Expected: all PASS, no lint errors (unused-import errors mean a leftover import in `TrustPage.tsx`).

Run: `grep -rn "PROVIDER_RELIABILITY\|Provider reliability" src/features/trust` 
Expected: no output.

- [ ] **Step 6: Check it in the browser**

- `/trust` shows "Audit", the Risk events summary/list and On-chain evidence, and no reliability cards. The sidebar says "Audit".
- Overview: the Lumen Reports degraded alert says "Review in catalog" and opens `/services` filtered to Lumen Reports.
- Command palette: typing "reliability" finds "Service catalog"; typing "evidence" finds "Audit".

- [ ] **Step 7: Commit**

```bash
git add src/features/trust/TrustPage.tsx "src/app/(dashboard)/trust/page.tsx" src/features/dashboard/nav.ts src/features/dashboard/nav.test.ts src/features/dashboard/CommandPalette.tsx src/features/dashboard/OverviewPage.tsx
git commit -m "refactor(audit): rename Trust & audit to Audit and move reliability to the catalog"
```

---

## Self-review

- **Spec coverage:** data field and demo join (Task 1); live mode leaves it undefined, tested (Task 1); drawer block with success and empty states and "Not measured yet" (Task 2); Trust page section removal and rename, route unchanged (Task 3); Overview link and palette keywords (Task 3); Provider studio untouched (Global Constraints); test strategy matches the spec's pure-helper approach.
- **Placeholders:** none.
- **Type consistency:** `attachReliability`, `hasHistory`, `describeIncidents`, `successBarWidth`, `DEMO_SERVICES` and `Service.reliability` are named identically across Tasks 1 and 2.
