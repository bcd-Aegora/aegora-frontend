# Spending rules modal design

Date: 2026-11-30

## Goal

Replace the right-side Spending rules drawer with a centered modal, and tighten the view/edit/publish UX without changing policy publish semantics or deep links.

## Decisions

| Topic | Choice |
| --- | --- |
| List page | Keep `/policies` list as the scanning surface |
| Presentation | Centered modal (not drawer) for one agent’s rules |
| View vs edit | One modal: view first, then 2-step form in place |
| First rules | “Set rules” / no-rules agents open straight into the form |
| Primitive | Shared `Modal` in `src/components/ui` (native `<dialog>`) |
| Behavior preserved | Discard confirm, busy lock, feedback notices, `?agent=` deep-link, role/revoked messaging, two-step publish |

## Shell

### `Modal`

- Native `<dialog>` + `showModal()` (focus trap, Esc, backdrop)
- Props mirror `Drawer`: `label`, `onRequestClose`, `onClosed`, `width` (`md` \| `lg`), `children`
- Centered; `lg` ≈ 40rem content width; max height with scrollable body
- Backdrop: `ink-deep` tint (same family as drawer)
- Body scroll lock while open
- Entrance: short scale/fade (not slide-from-right); honour `prefers-reduced-motion`
- Export from `src/components/ui/index.ts`

### `PolicyModal` (replaces `PolicyDrawer`)

- Same props and callbacks as today’s drawer (rename feedback type to `ModalFeedback`, keep a deprecated alias only if needed for a clean rename)
- Mount keyed by `agentId`
- Header: eyebrow “Spending rules”, Close; “View agent” when not editing
- Body: discard notice, feedback, loading/failed, then `PolicyCard` / form
- While editing: keep primary actions with the form steps (existing buttons); modal body scrolls if content is tall

## UX polish (in scope)

- Clearer modal hierarchy: agent name + badges remain the title of the body content
- Slightly roomier padding and a white modal surface on pearl page (glass-compatible)
- Step labels stay “Step 1 of 2” / “Step 2 of 2”
- No change to limit fields, validation rules, or review table contents

## Out of scope

- Changing publish API, draft validation, or carried rules
- Reworking the list table/toolbar
- Migrating Payments/Services drawers to `Modal`
- New shared form footer abstraction unless the modal needs it for sticky actions (prefer keep actions in `PublishPolicyForm`)

## Docs

- Update `DESIGN.md` Spending rules section: drawer → centered modal
- Update console primitives table to list `Modal`

## How we know

- Existing policy unit tests still pass
- Typecheck + eslint on touched files
- Manual: open from list, `?agent=`, Set rules → form, edit → review → cancel/discard, Esc/backdrop
