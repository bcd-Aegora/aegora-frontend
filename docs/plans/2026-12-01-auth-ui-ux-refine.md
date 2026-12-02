# Auth UI/UX refine Implementation Plan

> **For agentic workers:** Execute task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Quiet the cinematic auth shell toward Aegora’s design system and clarify demo vs SSO sheet actions without changing auth backends.

**Architecture:** Keep AuthShell / AuthStage / AuthForm / AuthOidcPanel. Cull stage decoration in CSS + JSX, rename demo secondary CTA copy, align DESIGN.md.

**Tech Stack:** Next.js App Router, React client components, `src/styles/auth.css`, existing Field/Button/Notice primitives.

**Spec:** `docs/specs/2026-12-01-auth-ui-ux-refine-design.md`

## Global Constraints

- Brand tokens only (indigo / ice / lilac / cyan / pearl; demo amber wash).
- No visitor-facing “SSO” / “Demo session” labels on the sheet.
- Auth CTA sheen stays auth-only; do not add glow layers.
- No Auth0 / session / RBAC changes.

---

### Task 1: Cull stage sparkles and hero-mark glow

**Files:**
- Modify: `src/features/auth/AuthStage.tsx`
- Modify: `src/styles/auth.css` (`.auth-sparkle*`, `.auth-heroMark::after`, soften leak/orbit/vignette)

- [ ] **Step 1:** Remove the five `auth-sparkle` spans from `AuthStage.tsx`.
- [ ] **Step 2:** Remove or neutralize `.auth-sparkle` rules and `.auth-heroMark::after` glow/animation in `auth.css`; slightly lower opacity on `.auth-lightLeak`, `.auth-orbitRing`, `.auth-vignette` if they still compete.
- [ ] **Step 3:** Spot-check `/login` in the running dev server (light).

---

### Task 2: Clarify demo secondary CTA copy

**Files:**
- Modify: `src/features/auth/AuthForm.tsx`

- [ ] **Step 1:** Change `COPY.login/signup.continue` to `Try demo workspace` and `continuing` to `Opening demo…`.
- [ ] **Step 2:** Update the Forgot? help line that says “use Continue below” to “use Try demo workspace below”.
- [ ] **Step 3:** Leave OIDC `Continue` CTA unchanged.

---

### Task 3: Shared sheet weight (OIDC + demo marks)

**Files:**
- Modify: `src/styles/auth.css` (`.auth-heroMark`, `.auth-path`, `.auth-assure` spacing if needed)
- Modify: `src/features/auth/AuthOidcPanel.tsx` / `AuthForm.tsx` only if markup must change for hierarchy

- [ ] **Step 1:** Flatten hero marks (no glow ring); keep tile + icon.
- [ ] **Step 2:** Ensure decision chips and OIDC path sit quieter under the CTA (spacing, not new chrome).

---

### Task 4: Align DESIGN.md

**Files:**
- Modify: `DESIGN.md` (Sign in and sign up section)

- [ ] **Step 1:** Update stage atmosphere notes: no sparkle field; no hero-mark glow rings; quieter leak/orbit/vignette.
- [ ] **Step 2:** Document demo secondary label **Try demo workspace**.

---

### Task 5: Verify

- [ ] **Step 1:** Run relevant frontend tests (`npm test` scoped if available, or auth-related vitest files).
- [ ] **Step 2:** Manual pass: demo login/signup, light/dark, narrow width; confirm reduced-motion still skips flight.
