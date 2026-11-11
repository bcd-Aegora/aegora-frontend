# Console unified pearl rail

Date: 2026-11-11  
Repo: `aegora-frontend`  
Status: approved in brainstorming; awaiting implementation plan

## Goal

Make the console sidebar share one fixed pearl / opal ground with the rest of the Operate console (and land closer to the landing atmosphere), so role switching does not recolor the product shell.

## Decisions

1. **Fixed pearl everywhere** — page wash and sidebar ground do not change by role.
2. **Approach: Unified pearl rail** — sidebar uses the same pearl family as the main console; separated only by a hairline border.
3. **Role as accent only** — role remains visible on the identity role line, active nav left accent, avatar ring, and demo role switcher — not on panel fills, rail glow, or page wash.
4. **Username lives in the sidebar** — header keeps workspace + tools; no duplicate username or second collapse control.

## Color & surfaces

- Console backdrop background: fixed `opal-wash` / pearl tokens only. Remove `--role-wash` from the painted ground.
- Sidebar background: same pearl family (no role-tinted gradient fill, no role rail glow overlay).
- Divider: hairline `#192b781a` (or existing console line token aligned to indigo).
- Demo banner: neutral pearl; no role-colored banner wash.
- Cards / identity strip: white / near-white on pearl (existing Operate pattern).
- Keep per-role `--role-accent` and `--role-accent-hover` for accent UI only.

## Sidebar structure (unchanged layout, refined chrome)

| Zone | Behavior |
| --- | --- |
| Top (pinned) | Brand wordmark + single collapse toggle |
| Middle (scroll) | Grouped nav: Control / Commerce / Workspace |
| Bottom (pinned) | Identity: avatar, display name, **one** role label, email; quiet “Base Sepolia · test network” |
| Collapsed | Mark + toggle; icon-only nav; avatar; cyan net indicator |
| Header | Workspace name, role switcher, command palette, network chip, sign out |
| Mobile | Horizontal nav; compact identity once under topbar |

Identity must not show both an uppercase role chip and a human role label (one role signal only).

## Implementation scope

Frontend only.

| File | Change |
| --- | --- |
| `src/lib/auth/role-theme.ts` | Keep accent/hover (and label helpers). Drop unused wash / bannerBg / bannerFg / railGlow (or leave unused only if a short transitional keep is cleaner — prefer delete). |
| `src/styles/console.css` | Fixed pearl backdrop; pearl rail; remove role-tinted rail background/glow; keep accent usage on nav active, identity role, avatar. |
| `src/features/dashboard/ConsoleShell.tsx` | Stop wiring wash/banner/railGlow CSS variables; keep accent vars. |

### Out of scope

- Backend / Matrix A RBAC behavior
- Landing page redesign
- New components or nav IA changes
- Changing which pages roles can see

## Success criteria

1. Switching Owner / Admin / Developer / Reviewer does **not** change page or sidebar ground color.
2. Current role remains readable in the sidebar identity line and via the header role switcher.
3. Active nav still uses a quiet accent (left bar / soft tint), not a loud filled pill wash of the whole rail.
4. One collapse control; username not duplicated in the desktop header.
5. `npm run typecheck` passes for touched areas.

## Risks

- Role differentiation becomes quieter — accepted; consistency over costume.
- If any CSS still references removed `--role-wash` / banner vars, clean those call sites in the same change.
