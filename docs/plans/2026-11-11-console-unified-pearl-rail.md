# Console Unified Pearl Rail Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the console sidebar and page share one fixed pearl / opal ground so role switching never recolors the shell; keep role visible only as quiet accents.

**Architecture:** Slim `ROLE_THEME` to accent + label metadata. Paint `.console-backdrop` and `.console-rail` from fixed pearl / `opal-wash` tokens only. Wire only `--role-accent` / `--role-accent-hover` from `ConsoleShell`. Preserve existing rail layout (pinned brand, scroll nav, pinned identity).

**Tech Stack:** Next.js App Router, React 19, TypeScript, Tailwind v4, CSS in `src/styles/console.css`

**Spec:** `docs/specs/2026-11-11-console-unified-pearl-rail-design.md`

## Global Constraints

- Fixed pearl everywhere — no `--role-wash` on page or rail.
- Role as accent only: identity role line, active nav, avatar ring, role switcher.
- Username in sidebar only on desktop; no second collapse control in header.
- One role label in identity (no `OWNER` chip + `Owner` text).
- Frontend chrome only — no RBAC, landing, or nav IA changes.
- Prefer tracked docs under `docs/specs/` / `docs/plans/`.

---

## File map

| File | Responsibility |
|------|----------------|
| Modify: `src/lib/auth/role-theme.ts` | Drop wash/banner/railGlow; keep label, accent, accentHover (chip optional — remove if unused) |
| Modify: `src/features/dashboard/ConsoleShell.tsx` | CSS vars: accent only; ensure identity shows one role line; no wash/banner/glow wiring |
| Modify: `src/styles/console.css` | Fixed pearl backdrop + pearl rail; remove role-tinted rail fill/glow; neutral banner |
| Modify: `src/features/dashboard/DemoRoleSwitcher.tsx` | No structural change unless types break; still uses `ROLE_THEME[role].accent` |

---

### Task 1: Slim `ROLE_THEME`

**Files:**
- Modify: `src/lib/auth/role-theme.ts`

**Interfaces:**
- Consumes: `SessionRole` from `./types`
- Produces: `ROLE_THEME: Record<SessionRole, { label: string; accent: string; accentHover: string }>` plus existing `displayNameFromEmail` / `initialsFromEmail`

- [ ] **Step 1: Replace theme object shape**

Replace the `ROLE_THEME` type and values with:

```ts
export const ROLE_THEME: Record<
  SessionRole,
  {
    label: string;
    accent: string;
    accentHover: string;
  }
> = {
  owner: {
    label: "Owner",
    accent: "#192b78",
    accentHover: "#30449a",
  },
  admin: {
    label: "Finance admin",
    accent: "#1a6f8c",
    accentHover: "#1a8fb0",
  },
  developer: {
    label: "Developer",
    accent: "#3d5aa8",
    accentHover: "#5267ba",
  },
  reviewer: {
    label: "Reviewer",
    accent: "#6b5a9a",
    accentHover: "#8470b5",
  },
};
```

Update the file comment to: accents only; page/rail ground is fixed pearl.

Keep `displayNameFromEmail` and `initialsFromEmail` unchanged.

- [ ] **Step 2: Grep for removed fields**

Run: `rg "wash|bannerBg|bannerFg|railGlow|\\.chip" src/lib/auth src/features/dashboard src/styles/console.css`

Expected: no remaining references to deleted theme fields (except this plan/spec docs).

- [ ] **Step 3: Typecheck**

Run: `npm run typecheck`  
Expected: failures only in `ConsoleShell` (and similar) still reading removed fields — fixed in Task 2.

- [ ] **Step 4: Commit**

```bash
git add src/lib/auth/role-theme.ts
git commit -m "Slim ROLE_THEME to accent metadata for fixed pearl console."
```

---

### Task 2: Wire `ConsoleShell` accents only

**Files:**
- Modify: `src/features/dashboard/ConsoleShell.tsx`

**Interfaces:**
- Consumes: `ROLE_THEME[role].{label,accent,accentHover}`, `displayNameFromEmail`, `initialsFromEmail`
- Produces: root style vars `--role-accent`, `--role-accent-hover` only

- [ ] **Step 1: Replace `roleVars`**

```ts
  const roleVars = {
    "--role-accent": theme.accent,
    "--role-accent-hover": theme.accentHover,
  } as CSSProperties;
```

Remove any assignment of `--role-wash`, `--role-banner-bg`, `--role-banner-fg`, `--role-rail-glow`.

- [ ] **Step 2: Confirm identity markup**

Desktop identity (expanded) must be exactly one of:

```tsx
<div className="console-rail-user">
  <span className="console-user-avatar" aria-hidden="true">{userInitials}</span>
  <p className="console-rail-identity-copy">
    <span className="console-rail-identity-name">{userName}</span>
    <span className="console-rail-identity-role">{theme.label}</span>
    <span className="console-rail-identity-email" title={session.email}>
      {session.email}
    </span>
  </p>
</div>
```

No `theme.chip` and no second role text. No header user pill. One rail collapse button only.

Remove `<div className="console-rail-glow" />` if present (glow CSS removed in Task 3).

Demo banner copy stays neutral (no role name required in the banner).

- [ ] **Step 3: Typecheck**

Run: `npm run typecheck`  
Expected: PASS

- [ ] **Step 4: Commit**

```bash
git add src/features/dashboard/ConsoleShell.tsx
git commit -m "Wire console shell to role accents only."
```

---

### Task 3: Fixed pearl CSS for backdrop + rail

**Files:**
- Modify: `src/styles/console.css`

**Interfaces:**
- Consumes: `--opal-wash`, `--brand-pearl`, `--brand-indigo`, `--role-accent`, `--role-accent-hover`
- Produces: fixed pearl shell; accent-only interactive chrome

- [ ] **Step 1: Fix `.console-backdrop` ground**

On `.console-backdrop`:

- Delete default `--role-wash`, `--role-banner-bg`, `--role-banner-fg`, `--role-rail-glow` custom properties (or leave unused — prefer delete).
- Set `background: var(--opal-wash);` (no `var(--role-wash)` layer).
- Keep `--role-accent` / `--role-accent-hover` defaults to brand indigo for safety.

- [ ] **Step 2: Neutral demo banner**

`.console-demo-banner` should use pearl/white ground and indigo/muted text, e.g.:

```css
.console-backdrop .console-demo-banner {
  border-bottom: 1px solid #192b7814;
  background: #f7f9ff;
  color: var(--brand-muted);
}
```

Do not use `var(--role-banner-bg)` / `var(--role-banner-fg)`.

- [ ] **Step 3: Pearl rail (no role tint fill)**

`.console-rail` (md+):

```css
border-right: 1px solid #192b781a;
background: color-mix(in srgb, var(--brand-pearl) 92%, #ffffff);
box-shadow: inset -1px 0 0 #ffffffb8;
```

Remove role-mix background gradients and role-tinted outer shadow. Delete `.console-rail-glow` rules if the element is gone.

- [ ] **Step 4: Keep accent-only nav / identity**

Ensure:

- `.console-nav-active` uses soft accent tint + left bar (`inset 3px 0 0 var(--role-accent)`), not a full bright filled pill that paints the rail.
- `.console-rail-identity-role` uses `color: var(--role-accent)`.
- `.console-user-avatar` may use a light accent mix for border/bg.
- No CSS property still references `--role-wash`, `--role-banner-*`, or `--role-rail-glow`.

- [ ] **Step 5: Grep cleanup**

Run: `rg "role-wash|role-banner|role-rail-glow|console-rail-glow" src/styles/console.css src/features/dashboard`

Expected: no matches.

- [ ] **Step 6: Typecheck + visual checklist**

Run: `npm run typecheck`  
Expected: PASS

Manual (dev server): switch Owner → Admin → Developer → Reviewer.

- [ ] Page ground color does not change  
- [ ] Sidebar ground color does not change  
- [ ] Identity role line updates  
- [ ] Active nav accent updates  
- [ ] Role switcher border/accent updates  
- [ ] Nav middle still scrolls; brand + identity stay pinned  
- [ ] Only one collapse control  

- [ ] **Step 7: Commit**

```bash
git add src/styles/console.css src/features/dashboard/ConsoleShell.tsx src/lib/auth/role-theme.ts
git commit -m "Unify console sidebar and page on fixed pearl ground."
```

---

## Spec coverage check

| Spec requirement | Task |
| --- | --- |
| Fixed pearl page + sidebar | Task 3 |
| Drop role wash / banner / rail glow | Tasks 1–3 |
| Role accent only | Tasks 1–3 |
| Username in sidebar; one collapse | Task 2 |
| One role label in identity | Task 2 |
| Out of scope RBAC/landing | — (no tasks) |
| Typecheck / visual success criteria | Task 3 Step 6 |
