# Auth sign-in / sign-up polish (wording, selective icons, signup focus)

Date: 2026-12-01  
Mode: Operate (auth task surface)  
Related: `docs/specs/2026-12-01-auth-ui-ux-refine-design.md`, `DESIGN.md`

## Goal

Make demo **sign up** clearly explain what a workspace is and how to finish the form, with formal wording, a short guided sequence, and selective SVG icons. Mirror only what also helps **sign in**. Light OIDC parity on reassurance copy. Stay inside the existing cinematic shell.

## Decisions

- Approach: refine shell (not quiet form-first, not redesign).
- Scope: demo signup primary; demo sign-in matched; OIDC reassurance only.
- Icons: signup guide steps only (drawn SVG, one stroke weight). No icons on every field. No sheet brand tile.

## Signup sheet

1. Title: “Create a workspace”
2. Lede: explain a workspace is the boundary for agents, policies, and payments.
3. Three-step guide (sequence matters): Name the workspace → Add your sign-in → Open the console. Compact icons + short labels.
4. Workspace field hint: “Visible to people you invite later.”
5. Soft line under primary CTA: demo session does not settle live funds.
6. Secondary: “Continue with a demo workspace” unchanged in role (ghost).

## Sign-in sheet

- Lede stays formal and task-clear.
- Same soft demo-funds line under primary CTA.
- No three-step guide (not needed to return).

## OIDC

- Keep typographic header + path list.
- Soft hint remains password-privacy focused.

## Non-goals

- Backend auth, OIDC config, members APIs.
- Building a first-party password IdP (rejected — ADR-0012 keeps portable OIDC).
- New fonts, palette, or mascot art.
- Kickers removed (committed auth chrome in DESIGN.md).

## Dual workflow (product)

Demo sheets in this spec are shown when auth mode is **demo** (`OIDC_*` unset, or non-prod `AEGORA_FORCE_DEMO=1`). OIDC mode keeps `AuthOidcPanel` only. Canonical write-up: `aegora-docs/engineering/AUTH0_LOCAL_OIDC.md`.

## Delivered

- `AuthSignupGuide` on demo signup; formal ledes; trust line under primary CTAs.
- No sheet brand-mark tile; typographic header + short rule.
- `AuthStatusFlash` for signed-out (clears query); `DESIGN.md` Sign in / sign up section updated.
- Guide details collapse on short desktop height and tablet/phone widths.
- Empty-membership console state (`NoWorkspaceEmpty`) aligned with the same formal language.
- Selective circular seals + trust lock; `AEGORA_FORCE_DEMO` dual workflow documented with ADR-0012 Accepted amendment.
