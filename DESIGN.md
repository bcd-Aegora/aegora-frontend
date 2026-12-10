# Aegora design system

<!-- impeccable:design-map -->
Rules:
- The Token Rule. A component that needs a new colour adds a token first.
- The Display-Only-For-Titles Rule. `font-display` belongs on titles and headings.
Don't:
- Don't use a dark hero-metric panel with big numbers above a list; use `FigureStrip`.
- Don't put a gradient, gloss or glow on a console button.
- Don't stack identical large-shadow white cards; vary weight by meaning.
- Don't show a raw error code or ISO timestamp as the main text.
- Don't repeat the same demo disclaimer on every screen; say it once where it applies.
Map: src/app/globals.css
Map: src/app/layout.tsx
Map: src/components/ui
Map: src/features/agents/AgentEmblem.tsx
Map: src/features/agents/AgentArt.tsx
Full: .impeccable/design-full.md (read a section when you need its detail)

## Colors

Every colour is a CSS token in `src/app/globals.css`, exposed to Tailwind as `ink`, `brand-*`, `surface`, `ok-*`, `warn-*` and `bad-*`. Components use the tokens, not raw hex.

- **Ink and brand:** `--ink` and `--brand-indigo` #192b78 for headings and body copy on light surfaces. `--brand-fill` #192b78 (hover `--brand-fill-hover` #30449a) with `--brand-on-fill` #ffffff for solid controls.
- **Secondary text:** `--brand-muted` #526492 for hints, metadata and helper copy.
- **Ground and surfaces:** `--brand-pearl` #f5f8ff for the page ground, `--surface` #ffffff for cards and fields, `--surface-hover` #eef2ff for hover fills, `--field-border` #8390bd for input borders.
- **Accent:** `--brand-cyan` #a4e8f6 is for focus and brand marks only, never success. `--brand-lilac` #cab2f6 is for selection and the mascot ribbon.
- **Decisions and state:** `--ok` #127562 (ALLOW), `--warn` #c48a12 (REVIEW), `--bad` #d93f45 (BLOCK). Text and icons use the ink variants `--ok-ink` #0b4a3d, `--warn-ink` #644b17 and `--bad-ink` #8c1f2b on the soft tints `--ok-soft` #dcf5ee, `--warn-soft` #fff1bf and `--bad-soft` #ffe5e0. Every state also carries a word.
- **Solid actions:** `--approve` #127562 (hover `--approve-hover` #0e6352) and `--danger-solid` #b3283a.
- **Dark mode** (`html[data-theme="dark"]`) remaps the same names rather than adding new ones: `--brand-pearl` #0c1224, `--surface` #171f3a, `--ok` #3dba9a, `--bad` #ef6d72, `--brand-fill` #c9d2ff.

### Named Rules
**The Token Rule.** A component that needs a new colour adds a token first. Raw hex in a component is a bug, even when it matches a token by eye.

## Typography

Two families, loaded in `src/app/layout.tsx` with `next/font/google` (latin subset). Bricolage Grotesque is `--font-display` (Tailwind `font-display`) and sets page titles, section headings and dialog titles. Hanken Grotesk is `--font-body` and sets body copy, labels, buttons and data.

- **Page title:** `PageHeader` renders `font-display`, `leading-[1.05]`, `tracking-tight`. Compact headers use 1.7rem to 2.15rem; standard headers use 1.95rem to 2.55rem.
- **Section heading:** `font-display font-semibold` at `text-lg` to `text-2xl`.
- **Body and controls:** Hanken Grotesk. Form input text is `text-base` (16px, so mobile browsers do not zoom). Most console copy is `text-sm`. Multi-line helper text uses `leading-relaxed`.
- **Figures:** money, counts and timestamps use `tabular-nums` so columns do not shift.

### Named Rules
**The Display-Only-For-Titles Rule.** `font-display` belongs on titles and headings. Labels, buttons, table cells and data stay in the body face.

## Components

Shared primitives live in `src/components/ui`. Feature code imports them rather than styling its own.

- **Button** (`Button.tsx`): `rounded-xl` (12px), `px-4 py-2.5`, `text-sm font-semibold`, 44px minimum height (ghost and danger drop to 36px from `md`). Variants: `primary` (`--brand-fill`), `approve`, `dangerSolid` (`--danger-solid`, hover `brightness-110`), `secondary` (surface with a 1px soft shadow, no border), `ghost`, `danger` (glass with rose text) and `link`. Disabled is 50% opacity with `cursor-not-allowed`. Pressing scales to 98% over 150ms.
- **Field** (`Field.tsx`): label sits above the input in `text-sm font-semibold`. `soft` (44px, tinted, inset shadow) is for tinted console surfaces. `outlined` (48px, `--field-border`, surface fill) is for white pages. Focus shows a brand border and a 3px ring. Hints are `text-xs` muted. Errors are `text-xs font-semibold` in `--bad-ink`, wired with `aria-invalid` and `aria-describedby`.
- **Notice** (`Notice.tsx`): inline message in a glass `rounded-xl` panel. `danger` uses `role="alert"`; every other tone uses `role="status"`.
- **StatusBadge** (`StatusBadge.tsx`): the only status language. A `rounded-full` pill with a dot and a word in `text-xs font-semibold`. Tones: success, warning, danger, neutral.
- **PageHeader** (`PageHeader.tsx`): title, one-sentence description, optional "Your move" line and actions. `compact` is for list pages whose content must show at once.
