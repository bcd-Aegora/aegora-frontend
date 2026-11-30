# Spending rules page UX refresh

Date: 2026-11-30

## Goal

Improve Spending rules UI/UX across list scanning, first-time/empty states, modal edit/publish, and overall polish — without changing publish semantics, deep links, or the list + centered modal architecture.

## Ambition

**Medium.** Keep `/policies` list + `PolicyModal`. Rethink attention cues, row clarity, empty guidance, and the two-step publish presentation.

## Decisions

| Topic | Choice |
| --- | --- |
| Architecture | Keep list + centered modal (already shipped) |
| Attention | PageHeader “Your move” when agents need attention; soft warn tint on “no rules” rows |
| List | Clearer no-rules copy; asset shown once with network meta; primary Set rules CTA unchanged |
| Empty | Stronger empty / no-match copy; point to Agents or clear filters |
| Modal form | Compact 2-step progress; live LimitScale preview on edit when amounts are valid; sticky action bar |
| Out of scope | Cards-vs-rows redesign, new filters, API/schema changes, migrating other drawers |

## List

1. **Header next** — When `attentionCount > 0` and filters are not already on attention-only, show PageHeader `next`: “N agents need spending rules or are paused.” with a control to turn on “Needs attention”.
2. **No-rules rows** — Soft `bg-warn-soft` surface (no side borders). Copy: “No budget until rules are set.” Primary **Set rules**.
3. **Rows with rules** — Keep three limit columns; show `asset · network` once under status/version instead of repeating asset on every amount when space allows (mobile keeps labels; desktop amounts stay tabular with asset on the first limit or in meta — prefer meta + bare numbers in columns for scanability).
4. **Failed load** — Keep Retry; no attention tint.

## Empty / first-time

- No agents: keep Go to agents; clarify “Spending rules belong to an agent.”
- No match: keep Clear filters; shorter description.
- Modal first rules: keep opening straight into the form.

## Modal publish

1. Replace bulky step banner with a **compact 2-step progress** (Limits → Review) plus short title.
2. On edit: when draft validates and `canDrawScale`, show **LimitScale** live preview under the fields.
3. **Sticky action bar** at the bottom of the modal scrollport for Review / Cancel / Publish / Back so actions stay reachable.

## Polish

- Consistent modal padding; header already shows agent name.
- Update `DESIGN.md` Spending rules section to match.

## How we know

- Existing policy unit tests pass
- Typecheck + eslint on touched files
- Manual: attention header, tinted no-rules row, Set rules → form with stepper + preview, review sticky actions
