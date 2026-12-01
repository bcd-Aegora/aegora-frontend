# UI craft pass Implementation Plan

> **For agentic workers:** Execute task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Craft-polish Auth → Console → Landing inside the incumbent design system.

**Architecture:** CSS + light JSX in auth/console/portal-marketing; no backend or token redesign.

**Tech Stack:** Next.js, `src/styles/auth.css`, console shell, portal-story / marketing CSS.

**Spec:** `docs/specs/2026-12-01-ui-craft-pass-design.md`

## Global Constraints

- Brand tokens only; evolve, don’t replace AERI / sky palette.
- OIDC sheet stays chip-free; demo keeps assure chips.
- Flat CTAs per `Button.tsx` / DESIGN.md.
- Honour reduced motion.

---

### Task 1: Auth sheet + stage

**Files:** `src/styles/auth.css`, optionally `AuthOidcPanel.tsx`, `DESIGN.md`

- [x] Soften OIDC pane frost; tighten OIDC body rhythm.
- [x] Enrich light-leak / vignette / pearl idle drift (motion-safe).
- [x] Spot-check `/login`.

### Task 2: Console calm

**Files:** `ConsoleShell.tsx` and/or console CSS / `OverviewPage.tsx`

- [x] Ease main padding / header stack density.
- [x] Spot-check `/overview` if reachable. (padding/`PageHeader` verified in code; overview needs session)

### Task 3: Landing first viewport

**Files:** portal-story / `landing.css` / HeroCopy as needed

- [x] Tighten first-viewport spacing; remove clutter only.
- [x] Spot-check `/`.

### Task 4: Docs + verify

- [x] Update `DESIGN.md` craft notes.
- [x] Browser screenshots; auth-related tests if cheap. (667 tests pass)
