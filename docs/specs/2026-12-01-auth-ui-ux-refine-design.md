# Auth UI/UX refine (demo + OIDC)

## Context

`/login` and `/signup` already ship the cinematic split shell from `DESIGN.md` (AERI stage, flood switch, cool OIDC vs warm demo). The pass refines that authored system so the pages feel like Aegora — not generic AI chrome — and so demo vs organization SSO share one clear sheet language.

Decisions locked in brainstorming:

- Approach: refine the existing cinematic shell (not quiet form-first, not a full redesign).
- Scope: both demo password forms and OIDC SSO panel.
- Style: stay inside `DESIGN.md` / `docs/BRAND.md` tokens, typography, and AERI identity. No new palette, fonts, or mascot art.

## Goals

1. Reduce visual noise that reads as generic AI (sparkle field, glowing hero marks, competing decorative weight).
2. Clarify demo primary vs secondary actions so **Try demo workspace** cannot be mistaken for the password submit.
3. Keep one shared sheet rhythm for demo and OIDC: kicker → title → lede → primary path → quiet secondary/reassurance → decision chips.
4. Preserve auth signature motion (flood / bloom) and reduced-motion skip; keep AERI error mood outranking play.
5. Update `DESIGN.md` Sign in / sign up notes so the written system matches what ships.

## Non-goals

- Auth backend, Auth0 / OIDC config, session or RBAC changes.
- New fonts, colour tokens, or mascot artwork.
- Console or marketing landing redesign.
- Removing the stage, flood switch, or decision chips (ALLOW / REVIEW / BLOCK).

## Primary users

- Visitors entering the demo console with workspace / email / password.
- Organization users continuing via SSO (`authMode === "oidc"`).
- Anyone using Light / Dark / System on the auth pane.

## Visual language

Keep:

- One continuous shell; form dock ~43%, stage ~57% on desktop.
- Cool ice/indigo for OIDC; warm amber wash for demo.
- Auth-only primary CTA sheen (`.auth-cta--primary`); do not add further glow layers.
- Decision chips as a quiet footer, not a promo strip.
- Pane brand signal: wordmark in the top bar.

Cull / quiet:

- Remove the sparkle field from the stage.
- Remove hero-mark outer glow rings (`::after` pulse); keep a flat mark tile if the mark stays.
- Soften orbit rings, vignette, and light-leak so they support AERI rather than compete with the form.

## Form UX

### Shared

- Same spacing rhythm, field focus treatment, and notice placement above the primary CTA.
- Errors remain actionable sentences; AERI activity `error` outranks typing/private/idle.
- No visitor-facing “SSO”, “Demo session”, or env/setup labels on the sheet (mode shown by colour and structure only).

### Demo (`AuthForm`)

- Primary: **Sign in** / **Create workspace**.
- Secondary ghost control label: **Try demo workspace** (replaces vague **Continue** / **Opening…** → **Opening demo…** while pending).
- Keep Forgot? inline help, Show/Hide password, Caps Lock hint, signup password rules.
- Workspace name + email draft across switch; password never carries.

### OIDC (`AuthOidcPanel`)

- Single **Continue** path; signup still redirects to login.
- Soft hint: “Aegora never sees your password.”
- Propose → decide → evidence path stays; reduce decorative weight so the CTA leads.

## Motion and access

- Keep cover/ebb flood on desktop and bloom on ≤1024px; reduced motion navigates immediately.
- 44px minimum targets; visible focus; existing short-height and mobile form-first stacking.

## Files expected to change

- `src/styles/auth.css` — atmosphere cull, quieter stage chrome, any sheet spacing tighten.
- `src/features/auth/AuthForm.tsx` — demo secondary copy; optional hero-mark simplification.
- `src/features/auth/AuthOidcPanel.tsx` — hierarchy/weight only if needed for shared rhythm.
- `src/features/auth/AuthStage.tsx` — remove sparkle nodes.
- `DESIGN.md` — Sign in / sign up section aligned to this refine.

## Success criteria

- Demo and OIDC both read as Aegora opal/indigo/pearl, not a template login.
- A first-time demo visitor can tell password submit apart from try-demo in under two seconds.
- Light and dark auth panes remain legible; reduced motion still skips the flight.
- `DESIGN.md` describes the quieter stage (no sparkle field / no hero-mark glow rings).

## Testing

- Manual: `/login` and `/signup` in demo mode; `/login` in OIDC mode if locally configured.
- Manual: light/dark, ≤480px and short laptop height, reduced motion.
- Existing auth unit tests (`stageVoice`, destination, session) still pass; add or adjust a copy assertion only if a test pins “Continue”.
