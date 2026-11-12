# Aegora design system

Updated November 9, 2026 after the color correction: original light opal marketing and pearl console. The existing AERI character, authored GLB, brand PNG and wordmark remain the identity.

## Foundations

| Token | Value | Use |
| --- | --- | --- |
| brand-indigo | #192b78 | Primary actions, console ink |
| ink-deep | #121f5c | Marketing atmosphere |
| marketing-ground | #f5f8ff | Public page ground |
| brand-pearl | #f5f8ff | Console / light text |
| brand-ice | #e5efff | Secondary surfaces |
| brand-lilac | #cab2f6 | Selection, mascot ribbon |
| brand-cyan | #a4e8f6 | Focus, verified / allowed accents |
| brand-muted | #526492 | Secondary light-surface text |
| marketing-muted | #526492 | Secondary dark-surface text |

Keep decision labels alongside semantic colors: ALLOW (cyan), REVIEW (amber), BLOCK (rose). Labels never depend on color or mascot expression.

Typography: existing Bricolage Grotesque for editorial headings and Hanken Grotesk for reading/UI. Hero 48–96px, section heads 32–64px, console titles 28–36px, body 16–18px, metadata 12–14px. Use tabular numerals for money; monospace only for identifiers/code. Tracking no tighter than -0.04em.

Spacing: 4/8/12/16/24/32/48/64/96/128px. Maximum marketing width 1280px; 24px mobile gutters. Grid: asymmetric two-column hero, broad editorial explanation, interactive workflow, demo workbench, console preview, developer section, closing CTA. Responsive changes at 640, 900 and 1200px; no horizontal page scrolling.

Controls: minimum 44px interaction area, 12px radius, visible focus, persistent labels, actionable validation text. Marketing panels use 12–16px radius, quiet border or restrained tinted shadow; console cards use 22px (see Surface weight). Pills only for short status and compact controls.

## Marketing (Persuade)

First viewport: the exact headline “Autonomy, without losing control.” beside the actual opal mascot, bounded by a policy-ring diagram labelled request / policy / evidence. The character is a guide; policy determines the decision. Primary CTA goes to the editable simulated decision; secondary opens the protected console demo.

Signature interaction: changing a transaction or a rule visibly changes the decision and its reasons. Six selectable workflow stages explain identity, policy, risk, human review, payment and evidence. No scroll hijacking or full-page floating actor.

Use the existing Three.js model only in the bounded hero. The original PNG is the first render and fallback. Reduced motion and motion-off preserve a static composition. No new mascot illustrations or altered silhouette.

## Console (Operate)

Pearl ground, white surfaces, indigo ink. Navigation and task hierarchy lead; financial amount, test asset/network, provider and policy consequence stay visible. Shared components also style the public console preview. Forms are explicit and reversible. The guided /preflight workspace is a simulation separate from production API contracts and existing sample ledgers.

### Console list pages: call the core, do not copy it

Agents, Policies, Approvals and the Service catalog share one set of primitives in `src/components/ui`. A new list page imports these and writes only its own columns and copy. If a page needs something they do not do, extend the primitive so every page gets it.

| Primitive | Use |
| --- | --- |
| `Toolbar`, `ClearFilters`, `ToggleChip` | Frosted panel holding search, chips and sort; the clear-filters text button; an on/off chip such as "Needs attention" |
| `SearchBox` | The only search field: pill, leading icon, `/` to focus, Escape or × to clear |
| `FilterChips`, `MenuSelect` | Single-select chips with counts; sort and category pills |
| `icons` | `SearchIcon`, `SortIcon`, `NetworkIcon`, `CategoryIcon`: one 16px grid, 1.8 stroke |
| `ListHeader`, `ROW_SURFACE`, `ROW_INTERACTIVE` | Column headings and the row surface; the page supplies only its grid template |
| `Drawer` | Right-side detail panel on native `<dialog>`; one eased entrance, honours reduced motion |
| `FigureStrip` | Quiet one-line counts above a list; no big stat cards. Shown only when the list has rows. Used on the catalog and Policies in place of the dark `HeroSummary` panel |
| `Monogram` | Initial tile for a provider or agent, always beside its name |
| `StatusBadge` | The only status language: dot plus word in a chip. Do not invent dot-only or colour-only variants |

No coloured left or side borders on cards or rows; status is a badge and words.

### Console buttons are flat

Inside `.console-backdrop`, `src/styles/console.css` overrides the glossy gradients in `Button.tsx`. Solid fills, no gradient, no inner highlight, no glow. The marketing site and auth pages keep the gloss on purpose: the landing carries the boldness, the console stays calm.

| Variant | Fill (hover) | Token |
| --- | --- | --- |
| primary | #192b78 (hover token) | `--brand-indigo`, `--brand-indigo-hover` |
| approve | #157a96 (#126a82) | `--approve`, `--approve-hover` |
| dangerSolid | #b3283a (hover `--bad-ink`) | `--danger-solid` |
| secondary | white, 1px soft shadow, no border | none |

White text on every fill measures at least 4.93:1 (AA). Use the tokens, never new hex values, when adding a button color.

### Surface weight

Depth means "look here", so resting surfaces stay quiet.

| Surface | Shadow |
| --- | --- |
| `glass-thin`, `ui-card--muted` | none; recessed, secondary groups |
| `glass` (default card, 22px radius) | 1px plus a small 6px/16px lift |
| `glass-strong`, `ui-card--featured` | deep; the one card a screen is about |
| `ui-card--attention`, `ui-card--danger` | deep and tinted amber or rose; a person must look |

At most one featured card per screen. Do not give every card the deep shadow.

### Console writing and states

- Show a reason as a sentence first. The machine code (`PROVIDER_NOT_VERIFIED`) is secondary, small and monospace, never the lead and never in approver-facing copy (`ReasonList`, `splitReason`).
- Show timestamps as a fixed UTC string ("12 Nov 2026, 13:51 UTC"), not raw ISO (`formatCaptured`).
- A group of preset buttons carries a visible label ("Try an example:") and `role="group"`.
- Only one state at a time per list: loading, failed, empty, no-match or list (`catalogView`). A failed load shows the Notice with Retry and no empty state beside it.
- Copy must match what exists. Do not claim "not wired yet" for a feature that has shipped.

### Don't (AI tells removed from the console)

- Don't use a dark hero-metric panel with big numbers above a list; use `FigureStrip`.
- Don't put a gradient, gloss or glow on a console button.
- Don't stack identical large-shadow white cards; vary weight by meaning.
- Don't show a raw error code or ISO timestamp as the main text.
- Don't repeat the same demo disclaimer on every screen; say it once where it applies.

## Motion and access

Use existing ease cubic-bezier(0.16,1,0.3,1), 160–250ms interaction changes. Hero motion stops with user pause, reduced motion, hidden document and offscreen scene. Semantic links/buttons/forms, visible focus, labelled tables and state text. Browser selection uses lilac/indigo; input caret and focus use brand colors.

## Product truth

No invented metrics, certifications, customers or live payment claims. Public decision labels are ALLOW / REVIEW / BLOCK only. Demonstration evidence is local illustrative data, never a blockchain receipt. x402 explanations are conceptual integration architecture, not a fabricated SDK. Canonical product docs live in aegora-docs.
