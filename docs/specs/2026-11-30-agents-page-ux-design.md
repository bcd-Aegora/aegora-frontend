# Agents page UX refresh

Date: 2026-11-30

## Goal

Structurally improve the Agents console page so operators see what needs attention first, create agents in a focused flow, and hand off cleanly to spending rules — without changing API contracts, lifecycle semantics, or RBAC.

## Ambition

**Structural.** Keep dual cards/list views and URL-backed listing state. Add an attention-first layout, move create into the shared `Modal` when a fleet exists, and tighten polish across toolbar, empty, and post-create.

## Decisions

| Topic | Choice |
| --- | --- |
| Landing priority | Attention first |
| Architecture | Attention spotlight + full fleet (not tabs) |
| Views | Keep Cards (default) + List; remember in browser |
| Create (empty fleet) | Inline hero form + How it works (unchanged role) |
| Create (has agents) | Centered `Modal` wrapping the existing create form |
| Post-create | Pin + highlight; sticky success with **Set spending rules** → `/policies?agent=` |
| Guide | Auto-open only when fleet is empty; otherwise toggle |
| Summary | Move “Your move” into `PageHeader.next`; drop the warn strip from the toolbar |
| Out of scope | Agent detail page redesign, revoke flow changes, new APIs, removing list view |

## Approaches considered

1. **Attention spotlight + fleet (chosen)** — Compact “Needs attention” block above the toolbar; full filtered fleet below. Create in modal when the list exists.
2. **Single sorted list only** — Stronger sort + header next; less structural lift.
3. **Attention \| All tabs** — Clearer split, but adds nav weight and duplicates filters.

## Attention

An agent needs attention when any of these apply (revoked never):

1. Frozen  
2. Needs spending rules (`rules.kind === "none"`)  
3. Waiting approvals (`waiting > 0`)  
4. Near or at daily settled budget (`limitMessage` non-null)  
5. Paused  

Priority order matches that list (frozen first). Pure helper `attentionFor(...)` returns ranked items with a reason label and primary href/action hint.

**UI**

- When ≥1 attention item and the fleet is not empty: show `AttentionSpotlight` above the toolbar — title “Needs attention”, up to **4** compact rows (emblem, name, reason, one CTA). If more than 4, a text control focuses the fleet and turns on the strongest related filter (needs rules when any missing; else clears to show all sorted by attention).
- `PageHeader.next`: short “Your move” line from an updated `summaryFor` (payable + frozen/missing; optionally waiting count when known). Link “Show who” scrolls to `#agent-attention`.
- Attention agents remain in the fleet list (spotlight is additive; no dual-list sync bugs).

## Create

- **Empty fleet:** keep inline `NewAgentPanel` + `HowItWorks`; no dismiss.
- **Has agents:** “+ New agent” opens `Modal` (`md`) with the same form fields/validation/suggestions; Cancel / Esc / backdrop close; focus returns to the New button.
- After success: close modal (if any), reset listing to default query, pin + highlight, announce, show fixed success `Notice` with **Set spending rules** (`ButtonLink` to `rulesHref(id)`). Auto-clear notice with the highlight timer (~4.2s) or on dismiss.

## Fleet / toolbar

- Toolbar: search, status chips, needs-rules toggle, clear, network, sort, view switch — no embedded overview strip.
- Cards/rows: keep bands and money facts; ensure waiting line and near-budget copy stay visible; needs-rules CTA stays outlined secondary.
- Pagination, URL sync, skeletons, load/error notices unchanged in behavior.

## Empty / no-match

- Empty + can write: guide + create (as today).  
- Empty + read-only: EmptyState.  
- No match: art + Clear filters (as today); shorter description if needed.

## Docs

Update `DESIGN.md` Agents section for attention spotlight, create modal, header next, and post-create handoff.

## How we know

- Unit tests for `attentionFor` / summary changes  
- Existing agent listing / summary tests still pass  
- Typecheck + lint on touched files  
- Manual: attention block, create modal, post-create → Set rules, empty fleet inline create  
