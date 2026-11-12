# Product audit, information architecture and visual direction

Date: 13 Nov 2026
Status: Approved in brainstorming, pending written-spec review
Scope: Project 1 of 4 (benchmark + feature audit). Projects 2–4 build on this document.

## 1. Decisions

| Decision | Choice | Consequence |
| --- | --- | --- |
| Audience | Developer teams **and** finance/approver teams | Two first-class paths: "first governed payment" for developers, "decide and prove" for approvers |
| Position | Governance layer **above** payment rails | x402, Circle Agent Wallets and similar rails are integrations shown in the UI ("Settles via x402 · Base Sepolia"), not competitors. Aegora never holds keys or wallets |
| Console structure | Role-adaptive console | One app; nav derived from permissions; at most 9 items, about 7 per non-owner role |
| Emergency stop | Owner and admin | Backend needs a real `incidents:write` permission (see §8) |

## 2. Market evidence

Sources are vendor docs and third-party write-ups, not hands-on testing.

- **x402 has no spend limits in the protocol.** Budgets are left to the client or wallet; the default client had no cap until an August 2026 SDK fix. A separate policy layer is the recommended pattern. ([CSA research note](https://labs.cloudsecurityalliance.org/research/csa-research-note-x402-agent-payment-sdk-flaws-20261025-csa/), [dev.to](https://dev.to/suraj_khaitan_f893c243958/your-ai-agent-can-pay-now-x402-ap2-and-ucp-are-not-your-spending-policy-3l25))
- **Circle Agent Stack (May 2026)** ships Agent Wallets with spend limits, per-service caps, allowlists and time-bounded sessions, MPC custody and x402 nanopayments. ([Circle docs](https://developers.circle.com/agent-stack/agent-wallets))
- **Nevermined** sells billing plans, keys, observability and merchant reconciliation ("which payment rule applied"). ([product](https://nevermined.ai/product/))
- **Payman** leads on approval thresholds, **Skyfire** on agent identity, **Stripe Issuing** on card-level caps and authorization webhooks. ([crosswalk](https://github.com/Pink-Agentic-Payments/agent-spending-controls-crosswalk), [fintechspecs](https://fintechspecs.com/blog/skyfire-vs-payman-vs-natural-ai-agent-payment-infrastructure/))

**Implication.** Basic caps are table stakes; Aegora's existing policy model (daily budget, per-payment max, approval threshold, provider and category rules, velocity, expiry, immutable versions, on-chain anchor) already matches or exceeds them. Differentiation must come from:

1. One policy across every rail.
2. A human approval line with a recorded reason.
3. A verifiable evidence trail per payment.
4. A workspace-wide emergency stop with an audit record.

## 3. Navigation

Derived from `ROLE_PERMISSIONS` in `src/lib/auth/permissions.ts`, not hardcoded per role.

| Item | Owner | Admin | Developer | Reviewer |
| --- | --- | --- | --- | --- |
| Home | ✓ | ✓ | ✓ | ✓ |
| Approvals | decide | decide | — | read |
| Agents | write | read | read | read |
| Spending rules (with Test tab) | write | write | read + test | read |
| Payments | ✓ | ✓ | ✓ | ✓ |
| Service catalog | ✓ | ✓ | ✓ | ✓ |
| Audit | ✓ | ✓ | — | ✓ |
| Developers | ✓ | ✓ | ✓ | — |
| Settings | ✓ | ✓ | ✓ | ✓ |
| Stop all payments (header) | ✓ | ✓ | — | — |

Removed from nav: **Policy simulator** (merged into Spending rules; `/preflight` route stays for demos and the landing link) and **Provider studio** (reached from Service catalog). The duplicate nav icon (simulator and Audit both use `trust`) disappears with the merge.

Mapping rule: an item shows when the role holds its read permission. Audit maps to `approvals:read` until the backend defines an audit permission; Developers maps to `preflight:run`. UI gating is UX only; the API remains authoritative.

## 4. Page audit

Legend: **Keep**, **Change**, **Merge**, **Remove**, **Add**.

### 4.1 Home (was Overview) — Change

| Item | Call | Detail |
| --- | --- | --- |
| Needs attention | Change | Moves to the top and becomes the featured card. Sources: pending approvals, paused agents, degraded providers, **active incidents**, **policies expiring within 7 days**, **agents above 80% of daily budget** |
| Four-stat card | Change | Becomes a `FigureStrip` below attention. No `CountUp` |
| Hero budget bar | Remove | Only reflected `INITIAL_POLICIES[0]`; replaced by the budget item in Needs attention |
| Today's requests chart + Recent requests | Merge | One block: compact chart above the five latest rows. Each row shows the decision line (§6.3) |
| Your agents spend bars | Move | To the Agents page |
| HowItWorks | Remove | Replaced by a first-run checklist (below) |
| First-run checklist | Add | Create an agent → set a spending rule → run a test preflight → see it in Payments. Steps tick from real data; the checklist hides when all four are done |

### 4.2 Approvals — Keep

Already strong: j/k/a/r shortcuts, required reject reason, double-submit guard, decision receipt, failed load never shown as an empty queue.

| Item | Call | Detail |
| --- | --- | --- |
| Outdated copy | Change | `ApprovalsPage.tsx:209` "Settlement is not wired yet" → state what actually happens with the stub settle adapter |
| Why it's here | Add | One line per request naming the triggering rule and version, e.g. "Above approval threshold 50 USDC · policy v3" (from backend reasons; not recomputed in the browser) |
| Expiry countdown | Add | Per row; already loaded as `expiresAt` |
| Bulk approve | Not now | Revisit when users ask |

### 4.3 Agents and Agent detail — Keep + Add

| Item | Call | Detail |
| --- | --- | --- |
| Spend bars | Add | Moved from Home |
| Freeze this agent | Add | Opens an agent-scoped incident via `POST /v1/risk/incidents`; same dialog as §5. Pause stays as the routine action |
| Connect this agent | Add | Agent ID + short preflight snippet, linking to Developers |

### 4.4 Spending rules + Policy simulator — Merge

| Item | Call | Detail |
| --- | --- | --- |
| Test tab | Merge | In the policy drawer: choose a sample payment, see ALLOW/REVIEW/BLOCK and reasons against this version and against an unpublished draft. Uses `POST /v1/preflight` in live mode and the existing simulator in demo mode. Shown only to roles with `preflight:run` (hidden for reviewer) |
| Version diff | Add | v2 → v3 field-by-field changes (daily budget 100 → 150) |
| Plain-language summary | Add | One sentence per rule: "Pays up to 5 USDC per call on Base Sepolia to verified providers; above 50 USDC goes to review; stops on 31 Dec 2026" |

### 4.5 Payments — Keep + Change

| Item | Call | Detail |
| --- | --- | --- |
| Payment drawer | Change | One drawer per row: decision and reasons, policy version, approval (who/when/note), settlement, receipt hash and anchor. Uses `/v1/audit/timeline/{paymentRequestId}` and `/v1/receipts/by-payment-request/{paymentRequestId}` |
| Settles via | Add | Column with rail and network |
| CSV export | Add | Of the filtered rows already loaded; formatting only, no financial logic |
| No funds moved | Change | Written as words on BLOCK and rejected rows |

### 4.6 Audit (was Trust) — Change

| Item | Call | Detail |
| --- | --- | --- |
| Data source | Change | Incidents from `GET /v1/risk/incidents`; remove mock `RISK_EVENTS` |
| Structure | Change | Three sections: Incidents (open and cleared, who and why) → Policy changes (version, publisher, hash, anchor) → Receipt evidence |
| RiskPulse headline | Remove | Replaced by a `FigureStrip` |
| Verify | Add | Per anchor: hash, explorer link, one sentence on what it proves and what it does not |

### 4.7 Service catalog — Keep + Add

| Item | Call | Detail |
| --- | --- | --- |
| Which agents can pay this | Add | In the service drawer, from policies already loaded; labelled as a summary, the backend decides |
| Pause consequence | Change | Dialog states "Agents will be blocked from paying this service" before confirming |
| Register a service | Add | Entry point to §4.8 |

### 4.8 Provider studio — Change into "Register a service"

- Real flow on existing endpoints: `POST /v1/providers` then `POST /v1/providers/{providerId}/services` (`providers:write`).
- A review step before saving shows price, asset, network and **payTo address** with the consequence: "Agents paying this service send funds to `0x…` on Base Sepolia."
- Incoming payments come from Payments filtered by provider; the hardcoded `INCOMING` list is removed.
- Not in the main nav until the backend has a provider role.

### 4.9 Developers — Add

| Part | Status | Detail |
| --- | --- | --- |
| Quickstart | Real | Create agent → `POST /v1/preflight` → handle ALLOW/REVIEW/BLOCK. Agent ID prefilled |
| Preflight console | Real | Build a request, send it, show raw request and response JSON side by side |
| Decision and error codes | Real | Searchable, from `REASON_COPY`: code → meaning → fix |
| API keys | Needs backend | Locked section with an honest explanation; no fake keys |
| Webhooks | Needs backend | Same locked treatment |

### 4.10 Settings — Change

| Item | Call | Detail |
| --- | --- | --- |
| Who can do what | Change | Generated from `ROLE_PERMISSIONS`; current copy lists roles that do not exist |
| Glossary | Remove | `Term` tooltips cover it in place; glossary becomes searchable in the command palette |
| Workspace, user, role, keys notice | Keep | |
| Members and invites | Add (locked) | Needs backend |

## 5. Emergency stop

Backend: `POST /v1/risk/incidents` (workspace or agent scope), `POST /v1/risk/incidents/{id}/clear`, `GET /v1/risk/incidents`.

- **Control:** "Stop all payments" in the console header for owner and admin. Quiet when idle.
- **Active state:** a rose-tinted bar on every console page: "All payments are blocked since 14:02 UTC by <name>: <reason>. [Clear]". Agent-scoped incidents show on that agent and in Home attention, not as a global bar.
- **Open flow:** a dialog states the consequence ("Every payment request will be BLOCKED until cleared. Pending approvals stay pending.") → required reason (min 3 characters) → confirm.
- **Clear flow:** same dialog shape, required reason.
- **States:** loading; opening is blocked while one is already active (shows the active one); validation failure (reason); permission denied (control hidden, API 403 shown as text); dependency failure (error notice; the UI never shows a stop that did not succeed).

## 6. Visual direction

### 6.1 Remove

| Pattern | Location |
| --- | --- |
| Frosted glass as default surface | `glass*` classes, `Toolbar` |
| Staggered entrance on load | `rise` with `--i` |
| Count-up numbers | `CountUp` |
| 22–24px radius stacked cards | `rounded-3xl`, `Card` |
| Gradient initial tiles | Overview agent list |
| Helper sentence under every title | `PageHeader` `next=` (keep only during first run) |
| Text arrows in buttons | Attention CTAs |
| Decorative headline metric | `RiskPulse` |

### 6.2 Rules

1. Lists are tables: ~44px rows, hairline dividers, money right-aligned with tabular numerals, asset · network in a fixed suffix position.
2. Radius: 8px controls, 12px panels, square drawer edge.
3. 1px borders on resting surfaces; shadow only for drawer, dialog, command palette and the one featured card.
4. Motion only on state change (drawer, decision confirm, incident bar, row leaving queue), 160–250ms, existing ease, reduced motion respected.
5. Bricolage for page titles only; Hanken elsewhere; monospace for IDs and hashes; uppercase only for table column headings.
6. Indigo and pearl in the console; teal/amber/rose only for ALLOW/REVIEW/BLOCK and incidents; lavender on marketing and auth only.
7. AERI in the console only at: empty approval queue, first-run checklist, incident cleared.
8. One-sentence page descriptions.

### 6.3 Decision line

A shared primitive in `src/components/ui`: `Request → Policy vN → Decision → Approval → Settlement → Receipt`. Each step is a word plus a mark; skipped steps are shown as skipped (e.g. BLOCK ends at Decision with "No funds moved"). Used on Home rows, Approvals detail, the Payments drawer and Audit. Accessible as an ordered list; never colour-only.

### 6.4 Page template

`Title + description + primary action` → `FigureStrip` (only with rows) → `Toolbar` → table → `Drawer`. Approvals keeps its split view. Home is a single column with attention first.

## 7. Landing (recorded for project 4)

Keep one motion sequence, not the portal opener plus the scroll film. Lead with the console and the decision line. Detailed design in project 4.

## 8. Backend dependencies

| Need | Blocks | Frontend behaviour until then |
| --- | --- | --- |
| `incidents:write` permission | Precise gating of emergency stop | Gate on owner/admin role; the API is authoritative |
| API keys endpoints | Developers → API keys | Locked section |
| Webhooks endpoints | Developers → Webhooks | Locked section |
| Members/invites endpoints | Settings → Members | Locked section |
| Provider role | Provider studio in nav | Reached from Service catalog |
| Audit read permission | Audit gating | Maps to `approvals:read` |
| Real settlement adapter | "Settles via" accuracy | Show rail/network from the transaction; label stub settlements as such |

## 9. Follow-up projects and order

1. **This spec** (audit + IA).
2. **Functional gaps:** emergency stop, Payments drawer, Audit on real incidents, Developers page, role-derived nav, Settings roles from permissions.
3. **Console visual redesign:** §6 rules, decision line, page template, Home rebuild, Spending rules Test tab merge.
4. **Landing redesign.**

Each gets its own spec → plan → build cycle. Project 2 comes before 3 so the redesign styles real screens, not ones about to change.

## 10. Verification expectations

- Every new data-driven view covers loading, empty, success, validation failure, permission denied and dependency failure (AGENTS.md).
- Emergency stop: unit tests for dialog validation and state transitions; an API failure never renders an active stop.
- Role nav: unit test that each role's visible items equal those derived from `ROLE_PERMISSIONS`.
- Settings roles table: test that it renders from `ROLE_PERMISSIONS`, so drift fails a test.
- Visual: layouts checked at 360, 390, 480, 768 and 1024px; no horizontal page scroll.
- Copy: no claim of features or settlement that do not exist.
