# Remove demo-data toggles from live workspaces

Date: 2026-12-10 · Status: approved design, not yet built

## Problem

Four console pages show a button that swaps live workspace data for browser-only sample data:

| Page | Button |
|---|---|
| Approvals | Try demo approvals (no backend) |
| Service catalog | Try demo catalog (no backend) |
| Payments | Try demo payments (no backend) |
| Audit | Try demo audit (no backend) |

The buttons appear only when the API is configured, so they mix fake data into a real workspace. On a payments product that is unsafe:

- A reviewer can "approve" a sample request and believe a real payment moved.
- The choice is saved in `localStorage` per workspace, so a later visit can open on sample data without the user noticing.
- "(no backend)" is developer language.

## Rule

**On a configured API, every page shows only API data.** Whether a page shows sample data depends only on `api.isConfigured()`. No button and no browser setting can change it.

## What stays

- Demo mode (no API configured): pages show sample data automatically, with the existing "Illustrative demo data" label.
- The Demo workspace sign-in for showing the product to others.
- Error handling: a failed load still shows the error panel, never an empty state. Approvals must never say "Queue is clear" when the queue failed to load.

## Changes

### Removed on live workspaces
- The four toggle buttons.
- On Approvals: the "Reset demo queue" button and the "Sample requests only…" line.
- Reading the saved mode keys. On load, each page deletes its old mode key so nothing is left behind. Saved sample catalog data is kept, because it only appears without an API.

### Empty states

Each empty page says what will appear and how to make it happen with real data on the test network. "Send a test payment →" links to `/preflight` and appears only for roles with the `preflight:run` permission. Other roles see the text without the button.

| Page | Title | Description | Action |
|---|---|---|---|
| Approvals | Queue is clear | When a spending rule sends a payment to a person, it waits here until someone approves or rejects it. To see how a review works, send a test payment that needs one. | Send a test payment → |
| Service catalog | No services yet | Agents can only pay services listed here. Add the providers you trust, with the price, asset and network. | Register provider or service (unchanged, `canWrite` only) |
| Payments | No payments yet | Every payment an agent asks for is recorded here with its decision (allowed, held for review or blocked) and whether it settled. | Send a test payment → |
| Audit · risk events | No risk events | Blocks, held payments and incidents appear here as they happen. | none |
| Audit · receipts | No receipt evidence yet | Each settled payment leaves a receipt you can check. Settle a test payment to create the first one. | Send a test payment → |

Demo-mode wording (no API) keeps its current text where it differs, for example the "Illustrative audit records only…" notice on Audit.

## Files

| File | Change |
|---|---|
| `src/features/approvals/ApprovalsPage.tsx` | Remove the toggle, reset button and stored-mode read. `isDemo = !api.isConfigured()`. New empty state. |
| `src/features/providers/ServicesPage.tsx` | Remove the toggle and stored-mode read/write. `demoCatalog = !api.isConfigured()`. Keep demo catalog storage for the no-API case. New empty text. |
| `src/features/transactions/TransactionsPage.tsx` | Remove the toggle. `live = configured`. New empty text and action. |
| `src/features/trust/TrustPage.tsx` | Remove the toggle. `live = configured`. New empty text and receipts action. |
| `src/features/transactions/demoViewPreference.ts` | Delete (only Payments and Audit used it). Its storage key is cleaned up once by the pages that used it. |
| `src/features/dashboard/TestPaymentLink.tsx` (new) | `ButtonLink` to `/preflight`, rendered only when the session role has `preflight:run`. |

No backend, API, schema or route changes. `/preflight` stays an unlisted protected route.

## Testing

- For each of the four pages, with the API configured and a saved `"demo"` mode in `localStorage`: the page renders live data or the live empty state, shows no "Try demo" button, and the stale key is removed.
- With no API configured: each page still shows sample data and the "Illustrative demo data" label.
- `TestPaymentLink`: rendered for a role with `preflight:run`, not rendered for one without (for example Reviewer).
- Approvals with a failed load: the error panel shows, not "Queue is clear".
- Full `npm test`, typecheck, `npm run lint`, `npm run build`, `git diff --check`.
- Browser check on a real empty workspace (QuantFin): the four pages show the new empty states and no demo button.

## Out of scope

- The Preflight page itself.
- Seeding a new workspace with real test data automatically.
- Members-page changes (IdP subject wording and the `email_verified` fix are tracked separately).
