# Create → first spending rules flow

Date: 2026-12-01

## Goal

Make “create agent → set first budget” feel like one continuous setup path — not create, then a sticky notice, then a separate rules trip. Reduce drop-off before rules are published.

## Problem

After PR #44, Set rules can open on Agents, but the handoff is still bolted on: create modal closes → success notice asks for a click → rules modal. Easy to dismiss and leave an agent with no budget.

## Ambition

**Focused.** Primary path only (create → first rules). Everyday edit/publish and Budgets spreadsheet polish stay follow-ups.

## Decisions

| Topic | Choice |
| --- | --- |
| Friction | Too many surfaces (A) + easy to leave without rules (C) |
| Approach | **Chain:** on successful create, auto-open first-rules modal in edit mode |
| Primary CTA | Modal opens itself — sticky “Set spending rules” is fallback only |
| Modal framing | First-run banner: agent was created; set limits so it can ask to pay |
| Dismiss without publish | Soft notice: no budget yet; Set rules again |
| Empty fleet | Same chain after inline create |
| Out of scope | Merging create+rules into one multi-step form wizard; Budgets redesign; API/RBAC changes |

## Flow

1. Operator creates an agent (modal or empty-fleet panel).
2. Create UI closes. Agent pins/highlights as today.
3. If `policies:write`: first-rules `PolicyModal` opens immediately in edit mode (focus managed via New button / list).
4. Banner explains this is the first budget. Two-step publish unchanged.
5. On publish success: normal success feedback; clear “first rules” framing.
6. If operator closes without publishing: show a compact notice that payments won’t settle until rules exist, with Set rules.
7. If no `policies:write`: keep a success notice without auto-opening edit (view-only roles).

## How we know

- Manual: create agent → rules modal opens without clicking Set rules; dismiss → soft notice; publish → agent shows rules.
- Typecheck + existing agents/policies tests.
- No API contract changes.
