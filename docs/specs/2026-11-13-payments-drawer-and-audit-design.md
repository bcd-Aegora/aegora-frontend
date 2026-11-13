# Payments drawer and Audit on real data

Date: 2026-11-13
Scope: second slice of follow-up project 2 in `2026-11-13-product-audit-and-ia-design.md` (§4.5 Payments, §4.6 Audit). Builds on PR #5 (role nav and emergency stop).

## 1. Goal

Finish the "evidence trail" part of the product: any payment can be opened to see exactly why it was allowed, held or blocked and what happened next, and Audit shows real incidents, policy changes and receipts.

## 2. Starting point

23 uncommitted files from another actor already implement part of this. The plan builds on them (user decision) and does not discard them:

- `transactions/mapAuditTimeline.tsx`, plus audit/receipt fetching and an inline expandable row in `TransactionsPage` and `RequestRow`.
- `trust/riskFromLedger.ts` (+ test) and a rewritten `TrustPage`.
- Unrelated files in that set (`RegisterCatalogPanel`, `ApprovalsSync`, Provider/Services edits) are not part of this slice. They are reviewed and committed separately, or left alone.

Step 0 of the plan: read all of them, run typecheck, lint and tests, and commit the in-scope files as a baseline in reviewable commits, only on the user's word.

## 3. Payments drawer

Replaces the inline expand (user decision: side drawer).

- Clicking a row opens a right-hand drawer using the existing `components/ui/Drawer`. `?tx=` deep links open it. A stale link still shows the existing "not found" notice.
- Content, in order: amount, asset/network, provider, agent; decision and plain-language reasons; policy version that decided it; approval (who, when, note); settlement status; receipt hash and anchor; the timeline. The live audit timeline has five steps (`request`, `preflight`, `approval`, `payment`, `receipt`); the drawer shows them as returned, and the policy version appears in the facts. The demo and fallback trail uses the seven-step reconstruction from `timeline.tsx`. Skipped steps are shown as skipped. A BLOCK ends at Decision with "No funds moved". Never colour-only.
- New `PaymentDrawer.tsx` owns the fetch of `GET /v1/audit/timeline/{id}` and `GET /v1/receipts/by-payment-request/{id}`. `TransactionsPage` keeps only the list and the selected id. `RequestRow` becomes a plain row that opens the drawer; the inline-expand props and the `auditByTx` bookkeeping go away.
- Live: timeline and receipt are fetched on open, once per request id. Timeline failure shows a warning and falls back to the reconstructed trail from the ledger row. A missing receipt is a normal state (BLOCK and unsettled payments), not an error.
- Demo mode: the reconstructed trail only, no fetch.
- States covered: loading, success, fetch failure, receipt not issued, permission denied. The API client is the only data path.

## 4. Audit page

Three sections: Incidents, Policy changes, Receipt evidence. Gated on `approvals:read` (spec §3).

- **Incidents.** Active incidents from `GET /v1/risk/incidents` (who opened, when, why), then the existing "Risk events" list derived from blocked and review decisions. Cleared incidents are not shown: the API returns only active ones. A one-line note says so, and the backend gap is recorded in §6. Nothing is reconstructed in the browser.
- **Policy changes.** Version, status, publisher, time and hash per agent (the policy API has no anchor field, so none is shown), aggregated client-side from `listPolicies(agentId)`. Labelled as a summary; the backend decides. If an agent's policies fail to load, that agent's row says so rather than disappearing.
- **Receipt evidence.** Unchanged from the working tree.
- Mappers stay pure and tested: `riskFromLedger.ts`, `mapAuditTimeline.tsx`, and a new policy-changes mapper with its own test file.

## 5. Testing

- Unit tests: the three mappers (timeline steps incl. skipped states, risk feed, policy changes).
- Existing suite, typecheck and lint stay green.
- Browser check against the local backend: open a row, deep link, timeline failure fallback, BLOCK row shows "No funds moved", Audit shows an active incident after Stop, reviewer sees Audit.

## 6. Out of scope and backend gaps

- Cleared-incident history: needs the backend to list cleared incidents.
- A dedicated audit permission (still mapped to `approvals:read`).
- Policy-change history as one endpoint (today it is per-agent).
- The console visual redesign, glossary move and landing page (separate plans).
