# Spending rules modal Implementation Plan

> **For agentic workers:** Execute task-by-task. Steps use checkbox syntax for tracking.

**Goal:** Replace the Spending rules right drawer with a centered `Modal` and keep publish behavior unchanged.

**Architecture:** Add a shared `Modal` primitive (native `<dialog>`), convert `PolicyDrawer` → `PolicyModal`, wire `PoliciesPage`, update `DESIGN.md`.

**Tech Stack:** Next.js / React client components, existing UI kit, CSS in `globals.css`.

**Spec:** `docs/specs/2026-11-30-spending-rules-modal-design.md`

## Global Constraints

- Do not change policy publish semantics, validation, or API mapping
- Preserve discard-on-dirty, busy lock, deep-link `?agent=`
- Follow existing native `<dialog>` patterns from `Drawer` / `IncidentDialog`
- No new dependencies

---

### Task 1: Shared `Modal` primitive

**Files:**
- Create: `src/components/ui/Modal.tsx`
- Modify: `src/components/ui/index.ts`
- Modify: `src/app/globals.css` (`.ui-modal` animation)

- [x] Implement `Modal` with `label`, `onRequestClose`, `onClosed`, `width` (`md`/`lg`), `children`
- [x] Centered dialog, scroll lock, backdrop click / Esc → `onRequestClose`
- [x] Export from barrel; add `.ui-modal` enter animation with reduced-motion guard

### Task 2: `PolicyModal` replaces `PolicyDrawer`

**Files:**
- Create: `src/features/policies/PolicyModal.tsx`
- Delete: `src/features/policies/PolicyDrawer.tsx`
- Modify: `src/features/policies/PoliciesPage.tsx`

- [x] Port drawer content to `Modal`; export `ModalFeedback` (and keep `DrawerFeedback` type alias = `ModalFeedback` if any external refs)
- [x] Switch `PoliciesPage` to `PolicyModal`
- [x] Remove `PolicyDrawer.tsx`

### Task 3: Light form/header polish + DESIGN.md

**Files:**
- Modify: `src/features/policies/PolicyModal.tsx` / `PublishPolicyForm.tsx` as needed
- Modify: `DESIGN.md`

- [x] Modal header/body spacing suitable for centered panel
- [x] Update DESIGN.md Spending rules + primitives table (drawer → modal)

### Task 4: Verify

- [x] `npx tsc --noEmit` (or project script)
- [x] `npm test` for policies tests
- [x] eslint on touched paths
