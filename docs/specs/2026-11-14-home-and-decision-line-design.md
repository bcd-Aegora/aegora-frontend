# Home rebuild and Decision line

Date: 2026-11-14
Scope: first slice of project 3 (console visual redesign) in `2026-11-13-product-audit-and-ia-design.md` (§4.1 Home, §4.3 spend bars, §6 visual direction, §6.3 Decision line). Branch `feat/home-and-decision-line` from `main`.

Not in this slice: Settings (role table, glossary removal), Spending rules Test tab, the global visual sweep (`Card`, glass, radii everywhere), Decision line on Approvals, the Payments drawer and Audit.

## 1. Goal

Open the console and see, in this order: what needs a person, a quiet summary of today, and the latest decisions each showing how far the request got. A new workspace sees a checklist instead of a tour.

## 2. What exists

`OverviewPage.tsx` (486 lines) loads agents, ledger, catalog and the first agent's policy, and renders hero budget bar, a four-stat card with `CountUp`, Needs attention, chart, Recent requests, "Your agents" spend bars and `HowItWorks`. Entrances stagger with `rise`. The hero bar reflects only the first agent's policy.

## 3. DecisionLine primitive

`src/components/ui/DecisionLine.tsx`, a pure view of steps; the mapping lives in `src/features/transactions/decisionLine.ts` (+ test).

Steps in order: Request, Policy vN, Decision, Approval, Settlement, Receipt. Each step is `{ id, label, state }` with state `done | skipped | pending | failed | unknown`, and renders a word and a glyph plus an sr-only state word, never colour alone. Rendered as an ordered list (`<ol>`), compact inline form for rows.

`buildDecisionLine(tx)` from existing `Transaction` fields:

| Step | Rule |
|---|---|
| Request | always done |
| Policy vN | done, label `Policy v{policyVersion}` |
| Decision | done, label shows ALLOW, REVIEW or BLOCK |
| Approval | ALLOW: skipped ("Not needed"); REVIEW: decided from the outcome (SETTLED or APPROVED_SETTLING done, AWAITING_APPROVAL pending, REJECTED failed, EXPIRED failed), not from `approvedBy`, which live rows may not carry; BLOCK: skipped |
| Settlement | SETTLED done; APPROVED_SETTLING pending; AWAITING_APPROVAL pending; REFUSED, REJECTED, EXPIRED skipped |
| Receipt | `receiptHash` present done; SETTLED without hash unknown; otherwise skipped |

A BLOCK, REJECTED or EXPIRED row ends with the words "No funds moved" using the existing `OUTCOME_MONEY` copy. The ledger carries no per-step timestamps, so none are shown. In demo mode it is sample data, labelled as before.

## 4. Home layout

Single column, in order:

1. Title and one sentence.
2. Needs attention (featured card when there are items; one calm line "Nothing needs you right now" when none, but only if the data needed to say so loaded).
3. `FigureStrip`: Active agents, Spent today, Waiting for approval, Requests today. No `CountUp`, no stagger.
4. One block: compact `ActivityChart` above the five latest rows, each row followed by its `DecisionLine`.
5. First-run checklist, only while incomplete.

Removed from Home: hero budget bar (`OverviewHero`), `HowItWorks`, `CountUp` usage, `rise` stagger, gradient initial tiles, arrow glyphs in attention buttons, and the "Your agents" panel.

### Needs attention sources

Existing: pending approvals, active agent-scoped incidents, paused agents, degraded or paused providers. New:

- Policy expiring within 7 days: active policy version whose `expiresAt` parses to a time between now and now + 7 days. Already-expired policies read "expired".
- Agent above 80% of its daily budget: settled spend today for that agent on the policy's asset and network, divided by the policy's `dailyBudget`, at or above 0.8.

Both need each agent's policies. These load per agent after the main data (`listPolicies`). Failures are tolerated per agent: if any agent's policies fail, Home shows a warning line "Couldn't check budgets and expiry for N agents" and does not show the "Nothing needs you" line. Amounts use `toNumber` (display only); the budget rule is a display threshold, the backend still decides every payment.

The builder is a pure function `buildAttention(input)` in `src/features/dashboard/buildAttention.ts` (+ test), extracted from the page.

### First-run checklist

Three steps ticking from real data, each linking to where to do it: an agent exists (`/agents`); an agent has an active policy (`/policies`); a payment request exists in the ledger (`/transactions`; the Developers page is not on `main` yet, so the step links to Payments). The spec's fourth step ("see it in Payments") cannot be distinguished from the third by data, so it is merged. Hidden when all are done. Pure `firstRunSteps(input)` (+ test). AERI may appear only here (spec §6.2 rule 7); otherwise none.

### Agents page

No change in this slice. Agent cards already show today's budget use through `AgentSpend` (demo) and the agent detail page (live), and the live list deliberately defers to the detail page rather than fetching the ledger. Removing "Your agents" from Home therefore loses only a duplicate; adding a ledger fetch to the Agents list is left to a later slice. (This replaces the earlier idea of moving the bars, which assumed they did not exist there.)

## 5. Visual rules applied locally

Home components use: 12px panels, 8px controls, 1px borders, no frosted glass, shadow only on the featured attention card, no entrance motion, Hanken text with a Bricolage page title, monospace for ids. Global `Card`, `glass*` and `FigureStrip` internals used by other pages are not restyled here except `FigureStrip`, which loses the glass surface for the new flat look (it is used on Approvals, Policies and Services, so the change is checked on those pages).

## 6. States

| State | Behaviour |
|---|---|
| Loading | Existing page skeleton |
| Load failure | Existing retryable notice; never shows an empty Home |
| No agents | Checklist leads; attention and chart omitted |
| Policies failed | Warning line; no "Nothing needs you" claim |
| Demo mode | "Sample data, no funds sent" label kept |
| Role | The route passes `role`; attention and checklist links appear only for pages the role can open (`can(role, ...)`), UX only |

## 7. Units

| Unit | Responsibility |
|---|---|
| `components/ui/DecisionLine.tsx` | Render steps, accessible, compact form |
| `transactions/decisionLine.ts` (+ test) | `buildDecisionLine(tx)` |
| `dashboard/buildAttention.ts` (+ test) | Attention items incl. expiry and 80% budget |
| `dashboard/firstRunSteps.ts` (+ test) | Checklist state |
| `dashboard/OverviewPage.tsx` | Compose; fetch; shrink |
| `transactions/RecentRequests.tsx` | Rows with decision lines |

## 8. Testing

- Unit: `buildDecisionLine` for every outcome (SETTLED with and without receipt, AWAITING_APPROVAL, APPROVED_SETTLING, REJECTED, EXPIRED, REFUSED/BLOCK); `buildAttention` (each source, expiry boundary at exactly 7 days, 80% boundary, expired policy, missing expiry, zero budget); `firstRunSteps`; the 80% rule matching by agentId or name and filtering by asset and network.
- Existing suite, typecheck, lint, build.
- Browser, live: Home order; decision lines on rows; checklist on an empty workspace; attention with a paused agent; policies-failed warning (simulate by a failing call); Demo mode renders. Layouts at 360, 390, 768 and 1024px with no new horizontal page scroll (the known `term-tip` overflow is pre-existing). `FigureStrip` looks right on Approvals, Policies and Services.

## 9. Out of scope

Settings, Test tab, version diff, global style sweep, Decision line elsewhere, per-step timestamps, AERI beyond the checklist, bulk anything.
