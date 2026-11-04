# Styling — Tailwind v4 best practices

Aegora uses **one Tailwind pipeline**. There is no second CSS framework and no CSS modules.

## Decision tree

| Need | Use |
| --- | --- |
| Spacing, typography, color, simple layout | Tailwind **utilities** in JSX (`className="…"`) |
| Shared brand color / font / radius token | `@theme` in `src/app/globals.css` → utilities like `bg-brand-ice` |
| Repeated primitive (Button, PageHeader) | `components/ui` + utilities |
| Nested / animated scenery (dunes, pearls, film route, AERI layers) | `@layer components` in `src/styles/*.css` |
| Per-file scoped styles | **Do not** — no `*.module.css` |

## File map

```text
src/app/globals.css     # single entry: Tailwind + tokens + base + imports
src/styles/scene.css    # shared opal-world primitives (marketing + auth)
src/styles/aeri.css     # AERI character layers / moods
src/styles/marketing.css# landing film layout / scroll chapters
src/styles/auth.css     # auth shell + stage layout
```

Import order in `globals.css`:

1. `tailwindcss`
2. shared `scene.css`
3. feature sheets (`aeri`, `auth`, `marketing`)
4. `:root` / `@theme` / `@layer base`

## Sharing rules

- **Tokens** are shared via `@theme` — never hard-code a second indigo in feature CSS when a token exists.
- **Scene chrome** (dunes, water, pearls, rings, aurora) lives in `scene.css` with `scene-*` classes. Marketing and auth compose those classes; they do not fork the gradients.
- **Feature layout** stays in `marketing.css` / `auth.css` (positions, breakpoints, chapter density).
- **Ordinary forms and console chrome** prefer utilities. Named `.auth-*` form classes are legacy density helpers — prefer utilities on new auth/console UI.

## What “all Tailwind” means here

Everything goes through Tailwind’s cascade and layers. Named classes in `src/styles` are Tailwind **component classes**, not a parallel stylesheet system. Prefer utilities first; reach for `@layer components` only when the rule set is awkward as a long utility string (multi-state animation, scroll film, character renderer).
