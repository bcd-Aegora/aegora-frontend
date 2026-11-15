# Register a Service Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the Service catalog the single place to register a provider and a service, with a safer form and a review step that shows where funds will go, retire the demo-data Provider studio, and link a service to its real payments.

**Architecture:** Two small pure modules (`validateServiceDraft`, `networkName`) hold the checks and naming. `RegisterCatalogPanel` becomes a two-step form (form, then review) that calls the existing `onCreateProvider`/`onCreateService` handlers in `ServicesPage` only on Confirm. `/provider` becomes a redirect; Payments reads an initial `?q=` search.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript, Tailwind v4 tokens, node:test via `tsx` (`npm test`), the typed `ApiClient`.

**Spec:** `docs/specs/2026-11-14-register-a-service-design.md` (read it and `AGENTS.md` first; the Next.js in this repo has breaking changes, check `node_modules/next/dist/docs/` before touching routing or redirects).

## Global Constraints

- **No `Co-Authored-By` trailers** on commits and no Claude footers.
- Work on branch `feat/register-a-service`. Stage only the files named in your task, by explicit path. Never `git add -A` or `git add .`, never `git stash`. Never `git worktree remove --force`, never delete a directory junction. Never read or print `.env` files.
- API calls only through the typed `ApiClient`. UI permission checks are UX only; the backend is authoritative. Do not recreate backend financial rules in the browser: the address, key and network checks are **format checks only**.
- The API has no price or asset field for services. Never invent or display one on the register flow.
- Registering must never read as allowing payment: the review step says Spending rules still decide.
- State is never colour-only. A failed save keeps the user on the review step with their values.
- Checks green after every task: `npm run typecheck`, `npm run lint`, `npm test`. After `typecheck` or `build`, restore tool-rewritten files: `git checkout -- tsconfig.tsbuildinfo next-env.d.ts` (those two only).
- One test file: `npx tsx --test <path>`.

## File Structure

| File | Responsibility |
|---|---|
| `src/features/providers/networkName.ts` + `.test.ts` (new) | `formatNetwork(id)`: known CAIP-2 ids to readable names |
| `src/features/providers/validateServiceDraft.ts` + `.test.ts` (new) | Pure format checks for provider and service drafts |
| `src/features/providers/RegisterCatalogPanel.tsx` (rewrite) | Form plus review step |
| `src/app/(dashboard)/provider/page.tsx` (rewrite), `src/features/providers/ProviderPage.tsx` (delete) | Redirect, remove demo studio |
| `src/features/providers/ServiceDrawer.tsx` (modify) | "See payments to this provider" link |
| `src/app/(dashboard)/transactions/page.tsx`, `src/features/transactions/TransactionsPage.tsx` (modify) | `?q=` initial search |

---

### Task 1: Network names and draft validation (pure)

**Files:**
- Create: `src/features/providers/networkName.ts`, `networkName.test.ts`, `validateServiceDraft.ts`, `validateServiceDraft.test.ts`

**Interfaces:**
- Produces:
```ts
export function formatNetwork(id: string): string; // "Base Sepolia (eip155:84532)" or the raw id
export type ProviderDraftErrors = { name?: string };
export type ServiceDraftErrors = Partial<Record<"providerId" | "externalKey" | "name" | "payTo" | "network", string>>;
export function validateProviderDraft(draft: { name: string }): ProviderDraftErrors;
export function validateServiceDraft(draft: {
  providerId: string; externalKey: string; name: string; payTo: string; network: string;
}): ServiceDraftErrors;
```

- [ ] **Step 1: Write the failing tests**

`networkName.test.ts`:
```ts
import assert from "node:assert/strict";
import test from "node:test";
import { formatNetwork } from "./networkName";

test("known networks get a readable name with the id kept", () => {
  assert.equal(formatNetwork("eip155:84532"), "Base Sepolia (eip155:84532)");
  assert.equal(formatNetwork("eip155:8453"), "Base (eip155:8453)");
  assert.equal(formatNetwork("eip155:1"), "Ethereum (eip155:1)");
});

test("an unknown or malformed id is returned unchanged", () => {
  assert.equal(formatNetwork("solana:mainnet"), "solana:mainnet");
  assert.equal(formatNetwork("not-a-network"), "not-a-network");
  assert.equal(formatNetwork(""), "");
});

test("surrounding spaces are ignored when matching", () => {
  assert.equal(formatNetwork(" eip155:84532 "), "Base Sepolia (eip155:84532)");
});
```
`validateServiceDraft.test.ts`:
```ts
import assert from "node:assert/strict";
import test from "node:test";
import { validateProviderDraft, validateServiceDraft } from "./validateServiceDraft";

const valid = {
  providerId: "prov_1",
  externalKey: "prov_orbital.search-1",
  name: "Deep search",
  payTo: "0x00000000000000000000000000000000000000a1",
  network: "eip155:84532",
};

test("a valid service draft has no errors", () => {
  assert.deepEqual(validateServiceDraft(valid), {});
});

test("the pay-to address must be 0x plus 40 hex characters", () => {
  for (const bad of ["", "0x", "0x123", "00000000000000000000000000000000000000a1", "0xZZ00000000000000000000000000000000000a1", `${valid.payTo}00`, " 0x00000000000000000000000000000000000000a1x"]) {
    const errors = validateServiceDraft({ ...valid, payTo: bad });
    assert.deepEqual(Object.keys(errors), ["payTo"], `expected ${JSON.stringify(bad)} to be rejected`);
  }
  assert.deepEqual(validateServiceDraft({ ...valid, payTo: `  ${valid.payTo}  ` }), {});
  assert.deepEqual(validateServiceDraft({ ...valid, payTo: "0xAbCdEf0000000000000000000000000000000001" }), {});
});

test("the external key is 2 to 64 safe characters", () => {
  for (const bad of ["", "a", "has space", "bad/char", "-leading", "é".repeat(3), "a".repeat(65)]) {
    assert.deepEqual(Object.keys(validateServiceDraft({ ...valid, externalKey: bad })), ["externalKey"], JSON.stringify(bad));
  }
  assert.deepEqual(validateServiceDraft({ ...valid, externalKey: "a".repeat(64) }), {});
});

test("the network must look like a CAIP-2 id", () => {
  for (const bad of ["", "84532", "eip155", "eip155:", ":84532", "eip 155:1", "eip155:84 532"]) {
    assert.deepEqual(Object.keys(validateServiceDraft({ ...valid, network: bad })), ["network"], JSON.stringify(bad));
  }
  assert.deepEqual(validateServiceDraft({ ...valid, network: "solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp" }), {});
});

test("the service name is 2 to 80 characters after trimming, and a provider is required", () => {
  assert.deepEqual(Object.keys(validateServiceDraft({ ...valid, name: " a " })), ["name"]);
  assert.deepEqual(Object.keys(validateServiceDraft({ ...valid, name: "x".repeat(81) })), ["name"]);
  assert.deepEqual(Object.keys(validateServiceDraft({ ...valid, providerId: "" })), ["providerId"]);
});

test("several problems are all reported at once", () => {
  const errors = validateServiceDraft({ providerId: "", externalKey: "", name: "", payTo: "", network: "" });
  assert.deepEqual(Object.keys(errors).sort(), ["externalKey", "name", "network", "payTo", "providerId"]);
});

test("a provider name is 2 to 80 characters after trimming", () => {
  assert.deepEqual(validateProviderDraft({ name: "Orbital Search" }), {});
  assert.deepEqual(Object.keys(validateProviderDraft({ name: " a " })), ["name"]);
  assert.deepEqual(Object.keys(validateProviderDraft({ name: "x".repeat(81) })), ["name"]);
});
```

- [ ] **Step 2: Run and see them fail**

Run: `npx tsx --test src/features/providers/networkName.test.ts src/features/providers/validateServiceDraft.test.ts`
Expected: FAIL, cannot find module.

- [ ] **Step 3: Implement**

`networkName.ts`:
```ts
const NAMES: Record<string, string> = {
  "eip155:84532": "Base Sepolia",
  "eip155:8453": "Base",
  "eip155:1": "Ethereum",
};

/** "Base Sepolia (eip155:84532)" for a known CAIP-2 id; any other value is returned unchanged. */
export function formatNetwork(id: string): string {
  const trimmed = id.trim();
  const name = NAMES[trimmed];
  return name ? `${name} (${trimmed})` : id;
}
```
`validateServiceDraft.ts`:
```ts
export type ProviderDraftErrors = { name?: string };
export type ServiceDraftErrors = Partial<
  Record<"providerId" | "externalKey" | "name" | "payTo" | "network", string>
>;

const EVM_ADDRESS = /^0x[0-9a-fA-F]{40}$/;
const EXTERNAL_KEY = /^[A-Za-z0-9][A-Za-z0-9_.-]{1,63}$/;
const CAIP2 = /^[-a-z0-9]{3,8}:[-_a-zA-Z0-9]{1,32}$/;

function nameError(value: string, what: string): string | undefined {
  const length = value.trim().length;
  if (length < 2) return `Enter a ${what} of at least 2 characters.`;
  if (length > 80) return `Keep the ${what} to 80 characters or fewer.`;
  return undefined;
}

/** Format checks only: the backend owns every real rule. */
export function validateProviderDraft(draft: { name: string }): ProviderDraftErrors {
  const name = nameError(draft.name, "provider name");
  return name ? { name } : {};
}

export function validateServiceDraft(draft: {
  providerId: string;
  externalKey: string;
  name: string;
  payTo: string;
  network: string;
}): ServiceDraftErrors {
  const errors: ServiceDraftErrors = {};
  if (!draft.providerId.trim()) errors.providerId = "Choose a provider.";
  if (!EXTERNAL_KEY.test(draft.externalKey.trim())) {
    errors.externalKey =
      "Use 2 to 64 letters, digits, dots, dashes or underscores, starting with a letter or digit.";
  }
  const name = nameError(draft.name, "service name");
  if (name) errors.name = name;
  if (!EVM_ADDRESS.test(draft.payTo.trim())) {
    errors.payTo = "Enter the full address: 0x followed by 40 hexadecimal characters.";
  }
  if (!CAIP2.test(draft.network.trim())) {
    errors.network = "Use a network id like eip155:84532 (namespace, a colon, then the reference).";
  }
  return errors;
}
```

- [ ] **Step 4: Run and see them pass**

Run: `npx tsx --test src/features/providers/networkName.test.ts src/features/providers/validateServiceDraft.test.ts`
Expected: all pass. (If the `" 0x...a1x"` pay-to case or the `"é".repeat(3)` key case passes validation, fix the regexes, not the tests.)

- [ ] **Step 5: Checks and commit**

Run: `npm run typecheck && npm run lint && npm test`, then `git checkout -- tsconfig.tsbuildinfo next-env.d.ts`.
```bash
git add src/features/providers/networkName.ts src/features/providers/networkName.test.ts src/features/providers/validateServiceDraft.ts src/features/providers/validateServiceDraft.test.ts
git commit -m "feat(providers): add format checks and readable names for registering a service"
```

---

### Task 2: Two-step register panel (form, then review)

**Files:**
- Modify (rewrite): `src/features/providers/RegisterCatalogPanel.tsx`
- Modify only if types force it: `src/features/providers/ServicesPage.tsx` (the panel keeps its exported types and props, so none is expected)

**Interfaces:**
- Consumes: `formatNetwork` and the validators (Task 1); `Button`, `Field`, `Notice` from `@/components/ui`.
- Produces (unchanged exports, `ServicesPage` depends on them): `RegisterProviderDraft = { name: string; verified: boolean }`, `RegisterServiceDraft = { providerId; externalKey; name; payTo; network; category }`, and `RegisterCatalogPanel` with props `{ providers: readonly {id:string;name:string}[]; busy: boolean; error: string | null; onCreateProvider(draft): void | Promise<void>; onCreateService(draft): void | Promise<void>; onCancel(): void }`.

Behaviour (all required):
- State `step: "form" | "review"`; switching the tab resets to `form` and clears errors.
- "Review" (form submit) trims, validates with Task 1; on errors show them under the fields and stay on the form; otherwise go to `review`.
- Pay-to starts **empty** (no default address). Provider "verified" defaults **false** and its label reads exactly: `Self-declared verified (set by you, not checked by Aegora)`.
- The review step shows, for a service: provider name (looked up from `providers`), service name, external key, category (or "None"), network via `formatNetwork`, the pay-to address in a `font-mono break-all` block, and these two sentences verbatim: `Agents paying this service send funds to <address> on <formatNetwork(network)>.` and `Registering a service does not allow any agent to pay it. Spending rules still decide.` For a provider: name and the verified declaration (`Self-declared verified: Yes/No`) plus the second sentence adapted: `Registering a provider does not allow any agent to pay it. Add a service and Spending rules still decide.`
- Buttons on review: "Confirm and register" (calls the handler; label `Saving…` while `busy`) and "Back" (returns to the form with all values kept; disabled while `busy`). The `error` prop is shown as a `Notice tone="warning"` on whichever step is visible. A failed save leaves the user on the review step with values intact.
- A `useRef` in-flight guard prevents a second confirm while the first handler promise is pending; the guard is cleared in `finally`. `Cancel` stays disabled while `busy`.
- Fields use `Field` with its `error` prop. The provider select uses the same select markup as today, with an `aria-invalid`/error line for `providerId`.

- [ ] **Step 1: Write the component**

```tsx
"use client";

import { type FormEvent, useRef, useState } from "react";
import { Button, Field, Notice } from "@/components/ui";
import { formatNetwork } from "./networkName";
import {
  validateProviderDraft,
  validateServiceDraft,
  type ProviderDraftErrors,
  type ServiceDraftErrors,
} from "./validateServiceDraft";

export type RegisterProviderDraft = {
  name: string;
  verified: boolean;
};

export type RegisterServiceDraft = {
  providerId: string;
  externalKey: string;
  name: string;
  payTo: string;
  network: string;
  category: string;
};

type ProviderOption = { id: string; name: string };

type Props = {
  providers: readonly ProviderOption[];
  busy: boolean;
  error: string | null;
  onCreateProvider: (draft: RegisterProviderDraft) => void | Promise<void>;
  onCreateService: (draft: RegisterServiceDraft) => void | Promise<void>;
  onCancel: () => void;
};

const DEFAULT_NETWORK = "eip155:84532";

type Tab = "provider" | "service";
type Step = "form" | "review";

/** Register a provider or attach a paid service. Nothing is saved until the review step is confirmed. */
export function RegisterCatalogPanel({
  providers,
  busy,
  error,
  onCreateProvider,
  onCreateService,
  onCancel,
}: Props) {
  const [tab, setTab] = useState<Tab>(providers.length > 0 ? "service" : "provider");
  const [step, setStep] = useState<Step>("form");
  const [providerName, setProviderName] = useState("");
  const [verified, setVerified] = useState(false);
  const [providerId, setProviderId] = useState(providers[0]?.id ?? "");
  const [externalKey, setExternalKey] = useState("");
  const [serviceName, setServiceName] = useState("");
  const [payTo, setPayTo] = useState("");
  const [network, setNetwork] = useState(DEFAULT_NETWORK);
  const [category, setCategory] = useState("data");
  const [providerErrors, setProviderErrors] = useState<ProviderDraftErrors>({});
  const [serviceErrors, setServiceErrors] = useState<ServiceDraftErrors>({});
  const inFlight = useRef(false);

  const switchTab = (next: Tab) => {
    setTab(next);
    setStep("form");
    setProviderErrors({});
    setServiceErrors({});
  };

  const providerDraft = (): RegisterProviderDraft => ({ name: providerName.trim(), verified });
  const serviceDraft = (): RegisterServiceDraft => ({
    providerId,
    externalKey: externalKey.trim(),
    name: serviceName.trim(),
    payTo: payTo.trim(),
    network: network.trim(),
    category: category.trim(),
  });

  const reviewProvider = (event: FormEvent) => {
    event.preventDefault();
    const errors = validateProviderDraft(providerDraft());
    setProviderErrors(errors);
    if (Object.keys(errors).length === 0) setStep("review");
  };

  const reviewService = (event: FormEvent) => {
    event.preventDefault();
    const errors = validateServiceDraft(serviceDraft());
    setServiceErrors(errors);
    if (Object.keys(errors).length === 0) setStep("review");
  };

  const confirm = async () => {
    if (inFlight.current || busy) return;
    inFlight.current = true;
    try {
      if (tab === "provider") await onCreateProvider(providerDraft());
      else await onCreateService(serviceDraft());
    } finally {
      inFlight.current = false;
    }
  };

  const selectedProviderName = providers.find((p) => p.id === providerId)?.name ?? providerId;
  const draft = serviceDraft();

  return (
    <div className="space-y-4 rounded-[1.35rem] border border-ink/5 bg-white/70 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-full bg-brand-ice p-1 text-sm font-semibold">
          <button
            type="button"
            className={`rounded-full px-3.5 py-1.5 ${tab === "provider" ? "bg-white text-brand-indigo shadow-sm" : "text-brand-muted"}`}
            onClick={() => switchTab("provider")}
            disabled={busy}
          >
            New provider
          </button>
          <button
            type="button"
            className={`rounded-full px-3.5 py-1.5 ${tab === "service" ? "bg-white text-brand-indigo shadow-sm" : "text-brand-muted"}`}
            onClick={() => switchTab("service")}
            disabled={busy || providers.length === 0}
          >
            New service
          </button>
        </div>
        <Button variant="secondary" onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
      </div>

      {error ? <Notice tone="warning">{error}</Notice> : null}

      {step === "review" ? (
        <section aria-label="Review before registering" className="space-y-4">
          <h3 className="font-display text-base font-semibold">Review before registering</h3>
          {tab === "provider" ? (
            <dl className="divide-y divide-ink/5 text-sm">
              <ReviewRow label="Provider name">{providerName.trim()}</ReviewRow>
              <ReviewRow label="Verification">
                Self-declared verified: {verified ? "Yes" : "No"}
              </ReviewRow>
            </dl>
          ) : (
            <>
              <dl className="divide-y divide-ink/5 text-sm">
                <ReviewRow label="Provider">{selectedProviderName}</ReviewRow>
                <ReviewRow label="Service name">{draft.name}</ReviewRow>
                <ReviewRow label="External key">{draft.externalKey}</ReviewRow>
                <ReviewRow label="Category">{draft.category || "None"}</ReviewRow>
                <ReviewRow label="Network">{formatNetwork(draft.network)}</ReviewRow>
                <ReviewRow label="Pay-to address">
                  <span className="font-mono text-xs break-all">{draft.payTo}</span>
                </ReviewRow>
              </dl>
              <p className="rounded-xl bg-warn-soft p-3 text-sm text-warn-ink">
                Agents paying this service send funds to{" "}
                <span className="font-mono text-xs break-all">{draft.payTo}</span> on{" "}
                {formatNetwork(draft.network)}.
              </p>
            </>
          )}
          <p className="text-sm text-brand-muted">
            {tab === "provider"
              ? "Registering a provider does not allow any agent to pay it. Add a service and Spending rules still decide."
              : "Registering a service does not allow any agent to pay it. Spending rules still decide."}
          </p>
          <div className="flex flex-wrap gap-3">
            <Button onClick={() => void confirm()} disabled={busy}>
              {busy ? "Saving…" : "Confirm and register"}
            </Button>
            <Button variant="secondary" onClick={() => setStep("form")} disabled={busy}>
              Back
            </Button>
          </div>
        </section>
      ) : tab === "provider" ? (
        <form className="grid gap-4 sm:grid-cols-2" onSubmit={reviewProvider} noValidate>
          <Field
            label="Provider name"
            value={providerName}
            onChange={(e) => setProviderName(e.target.value)}
            maxLength={80}
            placeholder="Orbital Search"
            error={providerErrors.name}
          />
          <label className="flex items-end gap-2 pb-2 text-sm">
            <input
              type="checkbox"
              checked={verified}
              onChange={(e) => setVerified(e.target.checked)}
              className="h-4 w-4 rounded border-ink/20"
            />
            Self-declared verified (set by you, not checked by Aegora)
          </label>
          <div className="sm:col-span-2">
            <Button type="submit">Review</Button>
          </div>
        </form>
      ) : (
        <form className="grid gap-4 sm:grid-cols-2" onSubmit={reviewService} noValidate>
          <div className="grid gap-1.5">
            <label className="text-sm font-semibold" htmlFor="reg-provider">
              Provider
            </label>
            <select
              id="reg-provider"
              className="ui-field min-h-11 w-full rounded-xl border border-transparent bg-white/70 px-3.5 text-sm"
              value={providerId}
              onChange={(e) => setProviderId(e.target.value)}
              aria-invalid={serviceErrors.providerId ? true : undefined}
            >
              {providers.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            {serviceErrors.providerId ? (
              <p className="text-xs font-semibold text-bad-ink">{serviceErrors.providerId}</p>
            ) : null}
          </div>
          <Field
            label="External key"
            value={externalKey}
            onChange={(e) => setExternalKey(e.target.value)}
            hint="Stable id used as paymentRequest.providerId"
            placeholder="prov_orbital_search"
            error={serviceErrors.externalKey}
          />
          <Field
            label="Service name"
            value={serviceName}
            onChange={(e) => setServiceName(e.target.value)}
            placeholder="Deep search"
            error={serviceErrors.name}
          />
          <Field
            label="Category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="data"
          />
          <Field
            label="Pay-to address"
            value={payTo}
            onChange={(e) => setPayTo(e.target.value)}
            className="font-mono text-xs sm:col-span-2"
            hint="The wallet that receives agents' payments. Check every character."
            placeholder="0x…"
            error={serviceErrors.payTo}
          />
          <Field
            label="Network"
            value={network}
            onChange={(e) => setNetwork(e.target.value)}
            hint="CAIP-2 id, e.g. eip155:84532 (Base Sepolia)"
            error={serviceErrors.network}
          />
          <div className="flex items-end">
            <Button type="submit">Review</Button>
          </div>
        </form>
      )}
    </div>
  );
}

function ReviewRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 py-2.5 sm:grid-cols-[10rem_1fr] sm:gap-4">
      <dt className="font-semibold text-brand-muted">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}
```
(`React.ReactNode` needs `import type { ReactNode } from "react"` if the lint rule rejects the global `React` namespace: use the import and `ReactNode`.)

- [ ] **Step 2: Run the checks**

Run: `npm run typecheck && npm run lint && npm test`
Expected: green. `ServicesPage` must compile unchanged (same exports and props). Then `git checkout -- tsconfig.tsbuildinfo next-env.d.ts`.

- [ ] **Step 3: Commit**

```bash
git add src/features/providers/RegisterCatalogPanel.tsx
git commit -m "feat(providers): review where funds will go before registering a provider or service"
```

---

### Task 3: Retire the Provider studio

**Files:**
- Modify (rewrite): `src/app/(dashboard)/provider/page.tsx`
- Delete: `src/features/providers/ProviderPage.tsx`

**Interfaces:** none produced. `ProviderPage` is imported only by `provider/page.tsx` (verify with Grep before deleting; if anything else imports it, report instead of deleting).

- [ ] **Step 1: Rewrite the route**

```tsx
import { redirect } from "next/navigation";

/** Provider studio is retired: registering a provider or service lives in the Service catalog. */
export default function Page() {
  redirect("/services");
}
```

- [ ] **Step 2: Delete the page and check nothing else used it**

Run: `git rm src/features/providers/ProviderPage.tsx` after `Grep "ProviderPage" src` shows only `ProviderPage.tsx` itself and the route you just rewrote.

- [ ] **Step 3: Checks and commit**

`nav.test.ts` still treats `/provider` as protected (it is in `UNLISTED_PROTECTED_HREFS`; do not edit nav). Run `npm run typecheck && npm run lint && npm test`, then `git checkout -- tsconfig.tsbuildinfo next-env.d.ts`.
```bash
git add "src/app/(dashboard)/provider/page.tsx" src/features/providers/ProviderPage.tsx
git commit -m "feat(providers): retire the demo Provider studio and redirect to the Service catalog"
```
(`git rm` already staged the deletion; the `git add` of the deleted path is harmless.)

---

### Task 4: Payments link from a service

**Files:**
- Modify: `src/app/(dashboard)/transactions/page.tsx`, `src/features/transactions/TransactionsPage.tsx`, `src/features/providers/ServiceDrawer.tsx`

**Interfaces:**
- Produces: `TransactionsPage` gains optional prop `initialQuery?: string` (initial value of the existing search box). The route reads `?q=`.

- [ ] **Step 1: Payments route and page**

`transactions/page.tsx`: change the props type to `searchParams: Promise<{ tx?: string; q?: string }>`, read `const { tx, q } = await searchParams;`, key the page `key={`${tx ?? "all"}|${q ?? ""}`}` and pass `initialQuery={q}`.
`TransactionsPage.tsx`: add `initialQuery` to the props (`initialQuery?: string`) and initialise `const [query, setQuery] = useState(initialQuery ?? "");`. Nothing else changes (the existing filter already matches provider names).

- [ ] **Step 2: Drawer link**

In `ServiceDrawer.tsx`, after the closing `</dl>` of the details list, inside the same container, add:
```tsx
<ButtonLink
  variant="secondary"
  href={`/transactions?q=${encodeURIComponent(service.providerName)}`}
>
  See payments to this provider
</ButtonLink>
```
and add `ButtonLink` to the existing `@/components/ui` import in that file (read the file's real imports and container first; keep the markup consistent with its neighbours).

- [ ] **Step 3: Checks and commit**

Run `npm run typecheck && npm run lint && npm test`, then `git checkout -- tsconfig.tsbuildinfo next-env.d.ts`.
```bash
git add "src/app/(dashboard)/transactions/page.tsx" src/features/transactions/TransactionsPage.tsx src/features/providers/ServiceDrawer.tsx
git commit -m "feat(providers): link a service to the payments made to its provider"
```

---

### Task 5: Browser verification and report (no source changes)

- [ ] **Step 1: Start the app.** Use an existing dev server on port 3000 if one is running (do not stop it) and confirm it serves this branch; otherwise start your own on another port and stop only that one. Use the claude-in-chrome tools (load via ToolSearch first; `tabs_context_mcp` first; create your own tab). Never trigger alert/confirm dialogs. Sign in with the app's demo login flow only. Never read or print `.env` files.
- [ ] **Step 2: Verify; record PASS / FAIL / NOT VERIFIED with one line of evidence each.**
  1. `/provider` redirects to `/services` (signed in); signed out it still redirects to `/login` first (curl without cookie: expect 307 to login).
  2. Service catalog "Register provider or service" opens the panel; the pay-to field is empty; the verified label reads "Self-declared verified (set by you, not checked by Aegora)" and is unchecked.
  3. Submitting the service form with an empty or malformed pay-to shows the field error and does not reach review; bad key and bad network show their errors.
  4. A valid service reaches the review step showing provider, service, key, category, network named, the full address and the sentence "Agents paying this service send funds to … on Base Sepolia (eip155:84532)." plus "Registering a service does not allow any agent to pay it. Spending rules still decide."
  5. Back returns to the form with every value kept.
  6. Live only: Confirm registers a provider and a service; the new service appears in the catalog with the success message. If the backend is down, NOT VERIFIED. (This creates real rows in the local demo workspace; say so.)
  7. A save failure keeps the user on the review step with the warning and values (induce by blocking the request in the page via a failed fetch override; do not alter source).
  8. A reviewer (no `providers:write`) sees no register control.
  9. A service drawer shows "See payments to this provider"; it opens `/transactions?q=<provider name>` with the search box filled and the list filtered.
  10. No hydration warning in the console on a hard reload of `/services`; no horizontal overflow at 390px for the panel.
- [ ] **Step 3: Full checks.** `npm run typecheck && npm run lint && npm test && npm run build` (if `build` runs out of memory report NOT VERIFIED; do not loop), then `git checkout -- tsconfig.tsbuildinfo next-env.d.ts`. Stop any dev server you started.
- [ ] **Step 4: Report** the checklist and any bug (file:line, repro). Do not push or open a PR.
