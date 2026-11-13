# Approvals: "why it's here" and expiry countdown

Date: 2026-11-13
Scope: third slice of follow-up project 2 in `2026-11-13-product-audit-and-ia-design.md` (§4.2 Approvals: "Why it's here" and "Expiry countdown"). Bulk approve stays out (spec §4.2: not now).

## 1. Goal

A finance approver scanning the queue sees, per request, why it needs a human and how long they have, without opening it.

## 2. What exists

- The detail pane already lists reasons (`REASON_COPY`), policy version and the expiry timestamp.
- Queue rows show the window length (`requestWindow`) and the expiry timestamp. `requestWindow` derives from the record's two timestamps and never reads the clock, so server and browser render the same text.
- Live approvals map `reasonCodes`, `policyVersion`, `requestedAt`, `expiresAt` through `mapApiApproval`. No new API call is needed.

## 3. Why it's here (user decision: reason + policy version only)

- One line under the service name on each **pending** queue row and at the top of the detail pane: `<headline> · policy v<N>`, e.g. `Above the approval threshold · policy v3`; with several reasons `Provider not verified +1 more · policy v3`.
- Headlines come from a new `REASON_HEADLINE: Record<ReasonCode, string>` (short phrases, one per code). The record type makes a new reason code fail typecheck until it has copy. Long `REASON_COPY` sentences stay in the detail pane.
- Leading reason: the first code that is not `ALLOW_WITHIN_POLICY`. If none qualifies the line reads `Held for review · policy v<N>`; it never invents a reason.
- The browser only formats backend data. It does not look up the policy or show a threshold amount (considered and declined: it needs an extra policy fetch and would show a summary the approval did not return).

## 4. Expiry countdown

- Pending rows (and the detail pane) show time left: `2h 10m left`, `45m left`, or `Expired`. Under one hour the label uses the warning tone. The words carry the meaning; colour is never the only signal.
- Hydration safety: the server and the first client render keep today's static `Expires <time>` text. After mount a `useNow` hook (one shared once-a-minute tick, `useSyncExternalStore`, server snapshot `null`) switches rows to the countdown.
- Past expiry the UI says `Expired` but does not disable Approve or Reject and does not change the record's status. The backend owns expiry; a late decision is handled by the existing approval error handling (`describeApprovalError`).
- Decided rows, the decided list and ordering are unchanged.

## 5. Units

| Unit | Responsibility |
|---|---|
| `approvals/whyHere.ts` (new) | Pure: `REASON_HEADLINE`, `whyLine(item)` |
| `approvals/timeLeft.ts` (new) | Pure: `timeLeft(expiresAt, now)` returns `{ label, tone: "ok" \| "soon" \| "expired" }` |
| `approvals/useNow.ts` (new) | Client hook, shared minute tick |
| `ApprovalQueue.tsx`, `ApprovalDetail.tsx` | Render the why line and countdown |

## 6. States and errors

- Loading, empty and failed-load states of the queue are unchanged.
- An unparseable `expiresAt` renders no countdown (falls back to the static text), not `Expired`.
- Demo mode uses the same code with `mockApprovals`; mock expiry times may already be past, which then correctly shows `Expired`.

## 7. Testing

- Unit (node:test): `whyLine` (leading reason, `+N more`, only `ALLOW_WITHIN_POLICY`, empty codes); `timeLeft` (hours and minutes, under an hour, exactly at expiry, past expiry, invalid date).
- Browser (demo mode, and live if the backend can run): queue rows and detail pane show the why line; countdown appears after mount without a hydration warning in the console; `Expired` row still allows a decision attempt.

## 8. Out of scope

Bulk approve; sorting by expiry; showing the threshold amount; push notifications for expiring approvals.
