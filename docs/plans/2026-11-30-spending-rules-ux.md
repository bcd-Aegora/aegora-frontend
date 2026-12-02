# Spending rules UX refresh Implementation Plan

**Goal:** Medium UX refresh for Spending rules list + modal per `docs/specs/2026-11-30-spending-rules-ux-design.md`.

**Architecture:** Keep list + `PolicyModal`. Improve attention cues, rows, empty copy, and publish form presentation.

**Tech Stack:** Existing React UI kit; no new deps.

---

### Task 1: List attention + rows + empty
- Modify `PoliciesPage.tsx`, `PolicyRow.tsx`, empty states
- [x] PageHeader `next` when attentionCount > 0
- [x] Warn-soft tint + clearer copy on no-rules rows
- [x] Asset once in meta; bare amounts in columns
- [x] Stronger empty / no-match copy

### Task 2: Modal form UX
- Modify `PublishPolicyForm.tsx`
- [x] Compact 2-step progress
- [x] Live LimitScale when draft valid
- [x] Sticky action bar

### Task 3: DESIGN.md + verify
- [x] Update DESIGN.md
- [x] tsc / tests / eslint
