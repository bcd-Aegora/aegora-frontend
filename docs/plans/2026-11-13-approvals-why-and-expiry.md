# Approvals: Why It's Here and Expiry Countdown Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Show, per pending approval, a one-line reason it needs a human (`<headline> · policy v<N>`) and a live "time left" countdown, in the queue rows and the detail pane.

**Architecture:** Two pure, unit-tested functions (`whyLine`, `timeLeft`) hold the logic. A tiny client hook (`useNow`, one shared minute tick via `useSyncExternalStore`, server snapshot `null`) and a small `ExpiryCountdown` component keep the server and first client render identical to today's static text, then switch to the countdown after mount. `ApprovalQueue` and `ApprovalDetail` only render the results.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript, Tailwind v4 tokens, node:test via `tsx` (`npm test`).

**Spec:** `docs/specs/2026-11-13-approvals-why-and-expiry-design.md` (read it and `AGENTS.md` first; the Next.js in this repo has breaking changes, check `node_modules/next/dist/docs/` before touching anything Next-specific).

## Global Constraints

- **No `Co-Authored-By` trailers** on commits and no Claude footers. Commit messages end at the body.
- Work on branch `feat/approvals-why-and-expiry`. **`README.md` and `src/features/trust/TrustPage.tsx` are modified in the working tree by someone else: never touch, stage, stash, revert or checkout them.** Stage only the files named in your task, by explicit path. Never `git add -A` or `git add .`, never `git stash`.
- Never `git worktree remove --force` or delete a directory junction.
- The browser only formats data the backend returned. Do not fetch policies, recompute rules, or compute whether a request "should" be expired for any purpose other than display text.
- Past expiry the UI says "Expired" but does NOT disable Approve or Reject and does NOT change a record's status; the backend is authoritative and the existing `describeApprovalError` handles a late decision.
- Meaning is never colour-only: the countdown label is words ("45m left", "Expired").
- The server render and the first client render must be identical (static `Expires <time>` text) so there is no hydration mismatch; the countdown appears only after mount.
- Checks that must be green after every task: `npm run typecheck`, `npm run lint`, `npm test`. After `typecheck` or `build`, restore tool-rewritten files with `git checkout -- tsconfig.tsbuildinfo next-env.d.ts` (those two only).
- One test file: `npx tsx --test <path>`.

## File Structure

| File | Responsibility |
|---|---|
| `src/features/approvals/whyLine.ts` (new) | Pure: `REASON_HEADLINE`, `whyLine` |
| `src/features/approvals/whyLine.test.ts` (new) | Tests |
| `src/features/approvals/timeLeft.ts` (new) | Pure: `timeLeft` |
| `src/features/approvals/timeLeft.test.ts` (new) | Tests |
| `src/features/approvals/useNow.ts` (new) | Client hook: shared minute tick |
| `src/features/approvals/ExpiryCountdown.tsx` (new) | Renders static text before mount, countdown after |
| `src/features/approvals/ApprovalQueue.tsx` (modify) | Why line and countdown on each row |
| `src/features/approvals/ApprovalDetail.tsx` (modify) | Why line under the service name; countdown in the Expires fact |

---

### Task 1: `whyLine`

**Files:**
- Create: `src/features/approvals/whyLine.ts`
- Test: `src/features/approvals/whyLine.test.ts`

**Interfaces:**
- Consumes: `ReasonCode` from `@/lib/domain/decision`; `ApprovalRequest` from `./types` (fields `reasonCodes: ReasonCode[]`, `policyVersion: number`).
- Produces:
```ts
export const REASON_HEADLINE: Record<ReasonCode, string>;
export function whyLine(item: Pick<ApprovalRequest, "reasonCodes" | "policyVersion">): string;
```

- [ ] **Step 1: Write the failing test**

```ts
import assert from "node:assert/strict";
import test from "node:test";
import { whyLine } from "./whyLine";

test("names the leading reason and the policy version", () => {
  assert.equal(
    whyLine({ reasonCodes: ["APPROVAL_REQUIRED"], policyVersion: 3 }),
    "Above the approval threshold · policy v3",
  );
});

test("counts the other reasons", () => {
  assert.equal(
    whyLine({ reasonCodes: ["PROVIDER_NOT_VERIFIED", "APPROVAL_REQUIRED"], policyVersion: 3 }),
    "Provider not verified +1 more · policy v3",
  );
  assert.equal(
    whyLine({
      reasonCodes: ["PER_TX_LIMIT_EXCEEDED", "APPROVAL_REQUIRED", "PROVIDER_NOT_VERIFIED"],
      policyVersion: 1,
    }),
    "Above the per-payment limit +2 more · policy v1",
  );
});

test("ALLOW_WITHIN_POLICY is never the reason", () => {
  assert.equal(
    whyLine({ reasonCodes: ["ALLOW_WITHIN_POLICY", "APPROVAL_REQUIRED"], policyVersion: 2 }),
    "Above the approval threshold · policy v2",
  );
});

test("with no usable reason it says so instead of inventing one", () => {
  assert.equal(whyLine({ reasonCodes: [], policyVersion: 3 }), "Held for review · policy v3");
  assert.equal(
    whyLine({ reasonCodes: ["ALLOW_WITHIN_POLICY"], policyVersion: 3 }),
    "Held for review · policy v3",
  );
});
```

- [ ] **Step 2: Run it and see it fail**

Run: `npx tsx --test src/features/approvals/whyLine.test.ts`
Expected: FAIL, cannot find module `./whyLine`.

- [ ] **Step 3: Implement**

```ts
import type { ReasonCode } from "@/lib/domain/decision";
import type { ApprovalRequest } from "./types";

/**
 * Short, one-line phrase per backend reason code, for the approval queue. The record type makes a
 * new code fail typecheck until it has copy. The long sentences live in REASON_COPY.
 */
export const REASON_HEADLINE: Record<ReasonCode, string> = {
  AGENT_INACTIVE: "Agent is paused or revoked",
  POLICY_EXPIRED: "Policy is outside its active window",
  ASSET_NOT_ALLOWED: "Asset not allowed",
  NETWORK_NOT_ALLOWED: "Network not allowed",
  CATEGORY_NOT_ALLOWED: "Category not allowed",
  PROVIDER_BLOCKED: "Provider is blocked",
  PROVIDER_NOT_VERIFIED: "Provider not verified",
  PER_TX_LIMIT_EXCEEDED: "Above the per-payment limit",
  DAILY_BUDGET_EXCEEDED: "Would exceed the daily budget",
  MONTHLY_BUDGET_EXCEEDED: "Would exceed the monthly budget",
  VELOCITY_LIMIT_EXCEEDED: "Too many requests too fast",
  DUPLICATE_REQUEST: "Duplicate request",
  REPEATED_FAILURES: "Repeated failed settlements",
  INCIDENT_ACTIVE: "An incident is active",
  APPROVAL_REQUIRED: "Above the approval threshold",
  ALLOW_WITHIN_POLICY: "Within policy",
};

/**
 * "Why it's here": the leading backend reason plus the policy version that raised it. Formats what
 * the backend returned; never recomputes a rule. No usable reason reads as "Held for review".
 */
export function whyLine(item: Pick<ApprovalRequest, "reasonCodes" | "policyVersion">): string {
  const reasons = item.reasonCodes.filter((code) => code !== "ALLOW_WITHIN_POLICY");
  const lead = reasons[0] ? REASON_HEADLINE[reasons[0]] : "Held for review";
  const more = reasons.length > 1 ? ` +${reasons.length - 1} more` : "";
  return `${lead}${more} · policy v${item.policyVersion}`;
}
```

- [ ] **Step 4: Run it and see it pass**

Run: `npx tsx --test src/features/approvals/whyLine.test.ts`
Expected: 4 pass.

- [ ] **Step 5: Run the checks and commit**

Run: `npm run typecheck && npm run lint && npm test`, then `git checkout -- tsconfig.tsbuildinfo next-env.d.ts`.
```bash
git add src/features/approvals/whyLine.ts src/features/approvals/whyLine.test.ts
git commit -m "feat(approvals): one-line reason and policy version for a waiting request"
```

---

### Task 2: `timeLeft`

**Files:**
- Create: `src/features/approvals/timeLeft.ts`
- Test: `src/features/approvals/timeLeft.test.ts`

**Interfaces:**
- Produces:
```ts
export type TimeLeftTone = "ok" | "soon" | "expired";
export type TimeLeft = { label: string; tone: TimeLeftTone };
/** null when expiresAt is not a valid date (caller falls back to static text). `now` is epoch ms. */
export function timeLeft(expiresAt: string, now: number): TimeLeft | null;
```

- [ ] **Step 1: Write the failing test**

```ts
import assert from "node:assert/strict";
import test from "node:test";
import { timeLeft } from "./timeLeft";

const EXPIRES = "2026-11-04T12:00:00.000Z";
const at = (iso: string) => Date.parse(iso);

test("hours and minutes while there is plenty of time", () => {
  assert.deepEqual(timeLeft(EXPIRES, at("2026-11-04T09:50:00.000Z")), { label: "2h 10m left", tone: "ok" });
  assert.deepEqual(timeLeft(EXPIRES, at("2026-11-04T10:00:00.000Z")), { label: "2h left", tone: "ok" });
});

test("exactly one hour left is still ok, under an hour is soon", () => {
  assert.deepEqual(timeLeft(EXPIRES, at("2026-11-04T11:00:00.000Z")), { label: "1h left", tone: "ok" });
  assert.deepEqual(timeLeft(EXPIRES, at("2026-11-04T11:15:00.000Z")), { label: "45m left", tone: "soon" });
});

test("rounds a partial minute up so it never reads 0m left", () => {
  assert.deepEqual(timeLeft(EXPIRES, at("2026-11-04T11:59:30.000Z")), { label: "1m left", tone: "soon" });
});

test("at or past expiry it says Expired", () => {
  assert.deepEqual(timeLeft(EXPIRES, at("2026-11-04T12:00:00.000Z")), { label: "Expired", tone: "expired" });
  assert.deepEqual(timeLeft(EXPIRES, at("2026-11-05T12:00:00.000Z")), { label: "Expired", tone: "expired" });
});

test("switches to days from 48 hours", () => {
  assert.deepEqual(timeLeft(EXPIRES, at("2026-11-01T12:00:00.000Z")), { label: "3d left", tone: "ok" });
});

test("an invalid date gives no countdown instead of a false Expired", () => {
  assert.equal(timeLeft("nope", at("2026-11-04T12:00:00.000Z")), null);
});
```

- [ ] **Step 2: Run it and see it fail**

Run: `npx tsx --test src/features/approvals/timeLeft.test.ts`
Expected: FAIL, cannot find module `./timeLeft`.

- [ ] **Step 3: Implement**

```ts
export type TimeLeftTone = "ok" | "soon" | "expired";
export type TimeLeft = { label: string; tone: TimeLeftTone };

/**
 * Display text for how long a reviewer has left. Presentation only: the backend decides when a
 * request actually expires. Returns null for an unparseable date so callers keep the static text.
 */
export function timeLeft(expiresAt: string, now: number): TimeLeft | null {
  const expires = Date.parse(expiresAt);
  if (!Number.isFinite(expires)) return null;
  const ms = expires - now;
  if (ms <= 0) return { label: "Expired", tone: "expired" };

  const minutes = Math.ceil(ms / 60_000);
  if (minutes < 60) return { label: `${minutes}m left`, tone: "soon" };

  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours >= 48) return { label: `${Math.round(hours / 24)}d left`, tone: "ok" };
  return { label: rest === 0 ? `${hours}h left` : `${hours}h ${rest}m left`, tone: "ok" };
}
```

- [ ] **Step 4: Run it and see it pass**

Run: `npx tsx --test src/features/approvals/timeLeft.test.ts`
Expected: 6 pass. (Check by hand that `at("2026-11-01T12:00:00.000Z")` is exactly 72h before expiry, giving `3d left`; if rounding disagrees, fix the implementation, not the test's intent.)

- [ ] **Step 5: Run the checks and commit**

Run: `npm run typecheck && npm run lint && npm test`, then `git checkout -- tsconfig.tsbuildinfo next-env.d.ts`.
```bash
git add src/features/approvals/timeLeft.ts src/features/approvals/timeLeft.test.ts
git commit -m "feat(approvals): compute how long a reviewer has left on a waiting request"
```

---

### Task 3: Clock hook, countdown component, and wiring

**Files:**
- Create: `src/features/approvals/useNow.ts`, `src/features/approvals/ExpiryCountdown.tsx`
- Modify: `src/features/approvals/ApprovalQueue.tsx`, `src/features/approvals/ApprovalDetail.tsx`

**Interfaces:**
- Consumes: `whyLine(item)` (Task 1), `timeLeft(expiresAt, now)` and `TimeLeftTone` (Task 2), `formatUtc(iso: string): string` from `@/lib/format`.
- Produces: `useNow(): number | null` (null on the server and before mount); `<ExpiryCountdown expiresAt: string; withTime?: boolean />`.

- [ ] **Step 1: Create `useNow.ts`**

```ts
"use client";

import { useSyncExternalStore } from "react";

const TICK_MS = 60_000;

let current = 0;
let timer: ReturnType<typeof setInterval> | null = null;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (timer === null) {
    current = Date.now();
    timer = setInterval(() => {
      current = Date.now();
      listeners.forEach((notify) => notify());
    }, TICK_MS);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && timer !== null) {
      clearInterval(timer);
      timer = null;
    }
  };
}

// The snapshot must be stable between ticks, so it is cached rather than read from Date.now() each call.
function getSnapshot(): number {
  if (current === 0) current = Date.now();
  return current;
}

/** Epoch ms, refreshed once a minute and shared by every subscriber. null on the server and before mount. */
export function useNow(): number | null {
  return useSyncExternalStore(subscribe, getSnapshot, () => null);
}
```

- [ ] **Step 2: Create `ExpiryCountdown.tsx`**

```tsx
"use client";

import { formatUtc } from "@/lib/format";
import { timeLeft, type TimeLeftTone } from "./timeLeft";
import { useNow } from "./useNow";

const TONE_CLASS: Record<TimeLeftTone, string> = {
  ok: "",
  soon: "font-semibold text-warn-ink",
  expired: "font-semibold text-bad-ink",
};

/**
 * Before mount (and on the server) this is today's static "Expires <time>". After mount it becomes
 * a countdown, so the server and first client render match. Display only: the backend owns expiry.
 */
export function ExpiryCountdown({ expiresAt, withTime = false }: { expiresAt: string; withTime?: boolean }) {
  const now = useNow();
  const left = now === null ? null : timeLeft(expiresAt, now);
  if (!left) return <>Expires {formatUtc(expiresAt)}</>;
  return (
    <time dateTime={expiresAt} title={`Expires ${formatUtc(expiresAt)}`} className={TONE_CLASS[left.tone]}>
      {left.label}
      {withTime ? <span className="font-normal text-brand-muted"> · expires {formatUtc(expiresAt)}</span> : null}
    </time>
  );
}
```

- [ ] **Step 3: Wire the queue rows**

In `src/features/approvals/ApprovalQueue.tsx`:
1. Add imports: `import { ExpiryCountdown } from "./ExpiryCountdown";` and `import { whyLine } from "./whyLine";`.
2. Below the line `<span className="mt-0.5 block truncate text-xs text-brand-muted">{entry.serviceName}</span>`, add:
```tsx
<span className="mt-1 block truncate text-xs font-medium text-brand-indigo">{whyLine(entry)}</span>
```
3. Replace `<span>Expires {formatUtc(entry.expiresAt)}</span>` with `<span><ExpiryCountdown expiresAt={entry.expiresAt} /></span>`.
4. `formatUtc` is still used in this file (the "Earliest expiry" line), so keep its import. Keep `requestWindow` as is.

- [ ] **Step 4: Wire the detail pane**

In `src/features/approvals/ApprovalDetail.tsx`:
1. Add imports: `ExpiryCountdown` from `./ExpiryCountdown` and `whyLine` from `./whyLine`.
2. Directly after `<p className="mt-1.5 text-sm text-brand-muted">{item.serviceName}</p>`, add:
```tsx
<p className="mt-1 text-sm font-medium text-brand-indigo">{whyLine(item)}</p>
```
3. In the Payment facts array, change `{ label: "Expires", value: formatUtc(item.expiresAt) },` to `{ label: "Expires", value: <ExpiryCountdown expiresAt={item.expiresAt} withTime /> },`. The array mixes string and element values; the renderer already prints `{fact.value}`, so only fix typing if `tsc` complains (annotate the array as `{ label: string; value: ReactNode; mono?: boolean }[]`, importing `ReactNode` as a type).
4. If `formatUtc` is now unused in this file, remove its import.

- [ ] **Step 5: Run the checks**

Run: `npm run typecheck && npm run lint && npm test`
Expected: all green; then `git checkout -- tsconfig.tsbuildinfo next-env.d.ts`.

- [ ] **Step 6: Commit**

```bash
git add src/features/approvals/useNow.ts src/features/approvals/ExpiryCountdown.tsx src/features/approvals/ApprovalQueue.tsx src/features/approvals/ApprovalDetail.tsx
git commit -m "feat(approvals): show why a request is waiting and how long is left on it"
```

---

### Task 4: Browser verification and report

**Files:** none changed unless a bug is found (report bugs; do not fix source in this task).

- [ ] **Step 1: Start the app in demo mode**

Run the frontend dev server in the background (`npm run dev`; if a server already owns port 3000, use that one). Demo mode needs no backend (override `NEXT_PUBLIC_API_BASE_URL` for the process only if the environment sets it and the backend is down; never print or read `.env` files or credentials). Use the claude-in-chrome tools (load with ToolSearch first; `tabs_context_mcp` first; create your own tab). Do not trigger alert/confirm dialogs. Sign in with the app's demo login flow.

- [ ] **Step 2: Verify on `/approvals`**

Record PASS / FAIL / NOT VERIFIED with one line of evidence each:
1. Each waiting row shows a why line such as `Above the approval threshold · policy v3` under the service name.
2. The detail pane shows the same why line under the service name and the Expires fact shows the countdown with the absolute time.
3. After load the row shows `Expired` (the demo requests are dated 2026-11-04) in the bad tone, with the words, and Approve/Reject are still enabled for that request (do not confirm a decision; stop at the confirmation step).
4. The browser console shows no hydration warning on a hard reload of `/approvals` (read console messages with a pattern such as `hydrat`).
5. Optional: override `Date.now` in the page (`Date.now = () => Date.parse("2026-11-04T10:00:00.000Z")`) and wait up to 60 seconds for the next tick; the first row should change to `11h 41m left` with the normal tone and a row near expiry to the `soon` tone. If the tick cannot be observed, mark NOT VERIFIED.
6. At 390px wide the queue row (why line and countdown) does not overflow horizontally; use an emulated iframe if the window cannot be resized.

- [ ] **Step 3: Full checks**

Run: `npm run typecheck && npm run lint && npm test && npm run build`, then `git checkout -- tsconfig.tsbuildinfo next-env.d.ts`. Stop any dev server you started.

- [ ] **Step 4: Report**

Report the checklist and any bug found (file:line, repro, what you saw). Do not push or open a PR; the controller asks the user first.
