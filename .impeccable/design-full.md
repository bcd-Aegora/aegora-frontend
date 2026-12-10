# Aegora design system

Updated December 1, 2026: cinematic auth dock (stage-led glass form, flat Button-matched CTAs) on the original light opal marketing and pearl console. The existing AERI character, authored GLB, brand PNG and wordmark remain the identity.

## Foundations

| Token | Value | Use |
| --- | --- | --- |
| brand-indigo | #192b78 | Primary actions, console ink |
| ink-deep | #121f5c | Marketing atmosphere |
| marketing-ground | #f5f8ff | Public page ground |
| brand-pearl | #f5f8ff | Console / light text |
| brand-ice | #e5efff | Secondary surfaces |
| brand-lilac | #cab2f6 | Selection, mascot ribbon |
| brand-cyan | #a4e8f6 | Brand accent, focus and the mascot's moods. Never a success colour |
| brand-muted | #526492 | Secondary light-surface text |
| marketing-muted | #526492 | Secondary dark-surface text |

Keep decision labels alongside semantic colors: ALLOW (deep teal-green `--ok` #127562 on every surface), REVIEW (amber), BLOCK (rose). Labels never depend on color or mascot expression.

Typography: existing Bricolage Grotesque for editorial headings and Hanken Grotesk for reading/UI. Hero 48–96px, section heads 32–64px, console titles 28–36px, body 16–18px, metadata 12–14px. Use tabular numerals for money; monospace only for identifiers/code. Tracking no tighter than -0.04em.

Spacing: 4/8/12/16/24/32/48/64/96/128px. Maximum marketing width 1280px; 24px mobile gutters. Grid: asymmetric two-column hero, broad editorial explanation, interactive workflow, demo workbench, console preview, developer section, closing CTA. Responsive changes at 640, 900 and 1200px; no horizontal page scrolling.

Controls: minimum 44px interaction area, 12px radius, visible focus, persistent labels, actionable validation text. Marketing panels use 12–16px radius, quiet border or restrained tinted shadow; console cards use 22px (see Surface weight). Pills only for short status and compact controls.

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

## Marketing (Persuade)

First viewport (portal opener): brand wordmark in nav, the exact headline “Autonomy, without losing control.”, one short supporting sentence, primary CTA to the simulated decision and secondary to the console — no ALLOW / REVIEW / BLOCK chip strip on the hero (those live in the playground / product truth). Quiet folio captions may sit in the corners. The character / glass stage is the dominant visual; policy-ring language continues in the film continuum.

Signature interaction: changing a transaction or a rule visibly changes the decision and its reasons. Six selectable workflow stages explain identity, policy, risk, human review, payment and evidence. No scroll hijacking or full-page floating actor.

Use the existing Three.js model only in the bounded hero. The original PNG is the first render and fallback. Reduced motion and motion-off preserve a static composition. No new mascot illustrations or altered silhouette.

## Console (Operate)

Pearl ground, white surfaces, indigo ink. Navigation and task hierarchy lead; financial amount, test asset/network, provider and policy consequence stay visible. Main column uses generous padding; compact `PageHeader` titles stay a step smaller than marketing so the work below leads. Shared components also style the public console preview. Forms are explicit and reversible. The guided /preflight workspace is a simulation separate from production API contracts and existing sample ledgers.

### Console list pages: call the core, do not copy it

Agents, Policies, Approvals and the Service catalog share one set of primitives in `src/components/ui`. A new list page imports these and writes only its own columns and copy. If a page needs something they do not do, extend the primitive so every page gets it.

| Primitive | Use |
| --- | --- |
| `Toolbar`, `ClearFilters`, `ToggleChip` | Frosted panel holding search, chips and sort; the clear-filters text button; an on/off chip such as "Needs attention" |
| `SearchBox` | The only search field: pill, leading icon, `/` to focus, Escape or × to clear |
| `FilterChips`, `MenuSelect` | Single-select chips with counts; sort and category pills (custom listbox menus) |
| `SelectField` | Native form `<select>` with Field soft/outlined appearance — use instead of hand-rolled selects |
| `icons` | `SearchIcon`, `SortIcon`, `NetworkIcon`, `CategoryIcon`: one 16px grid, 1.8 stroke |
| `ListHeader`, `ROW_SURFACE`, `ROW_INTERACTIVE` | Column headings and the row surface; the page supplies only its grid template |
| `Drawer` | Right-side detail panel on native `<dialog>`; one eased entrance, honours reduced motion |
| `Modal` | Centered focused panel on native `<dialog>`; used for Budgets view/edit; one eased entrance, honours reduced motion |
| `FigureStrip` | Quiet one-line counts above a list; no big stat cards. Shown only when the list has rows. Used on the catalog in place of the dark `HeroSummary` panel. Skip it when the filter chips already carry the counts, as on Budgets |
| `Monogram` | Initial tile for a provider or agent, always beside its name |
| `StatusBadge` | The only status language: dot plus word in a chip. Do not invent dot-only or colour-only variants |

No coloured left or side borders on cards or rows; status is a badge and words.

### Buttons are flat everywhere

`Button.tsx` is the source for console, marketing, and auth: solid fills, no gradient, no inner highlight, no glow, no hover shimmer. Boldness on the landing comes from scale, the mascot and the scene, not from button gloss. Auth primary CTAs (`.auth-cta--primary`) use the same flat `--brand-fill` treatment (demo: flat `--warn-ink`); they only differ in full-width height on the sheet.

| Variant | Fill (hover) | Token |
| --- | --- | --- |
| primary | #192b78 (hover token) | `--brand-indigo`, `--brand-indigo-hover` |
| approve | #127562 (#0e6352) | `--approve`, `--approve-hover` (global `:root` tokens) |
| dangerSolid | #b3283a (hover `brightness-110`) | `--danger-solid` |
| secondary | white, 1px soft shadow, no border | none |

White text on every fill measures at least 4.93:1 (AA); approve is 5.61:1. Success is a deep teal-green so it stays distinct from the brand cyan and darker than the coral BLOCK red, but a label always accompanies the colour. Use the tokens, never new hex values, when adding a button color.

### Surface weight

Depth means "look here", so resting surfaces stay quiet.

| Surface | Shadow |
| --- | --- |
| `glass-thin`, `ui-card--muted` | none; recessed, secondary groups |
| `glass` (default card, 22px radius) | 1px plus a small 6px/16px lift |
| `glass-strong`, `ui-card--featured` | deep; the one card a screen is about |
| `ui-card--attention`, `ui-card--danger` | deep and tinted amber or rose; a person must look |

At most one featured card per screen. Do not give every card the deep shadow.

Console card fills are flat: white by default, a flat tint for muted, attention (amber) and danger (rose). No white-to-blue tint gradients on cards. The lavender wash is the only gradient ground.

### No dark panels in the console

The console has no dark indigo panel. Summary blocks (Payments, Audit, Provider) are a light `glass` card with a smaller indigo headline number, a split bar on a pale track, and a quiet row of figures divided by hairlines. The Approvals request header is a pearl band with indigo text. Counts only need `FigureStrip`; use the light card when a page also needs a bar or a headline total. The dark indigo (`--ink-deep`) stays on marketing and as the drawer backdrop.

### Appearance (light / dark)

Light is the product default. Visitors can choose Light, Dark, or System (follow the device). The preference is stored in this browser (`aegora.theme`) and applied as `data-theme` on `<html>` before paint.

- **Canonical control:** Settings → Appearance (segmented Light / Dark / System).
- **Quick flip:** moon/sun icon in the console topbar (beside Jump to / Command Palette). Auth pages stay theme-free — the wordmark links home; appearance is chosen after sign-in.
- Dark remaps brand tokens and glass/console/auth chrome; it does not introduce a separate dark-indigo “metric panel” language. Marketing film chapters keep their own cinematic dark passages and are not driven by this preference.
- **Contrast:** White fills are **not required** in dark mode. Best dark is layered indigo night: elevated `--surface` panels slightly lighter than the wash, pearl `--ink` copy, soft cyan/lilac rims. White appears only as 1px highlights. Solid controls use `--brand-fill` (pale indigo) + `--brand-on-fill` (deep night). Soft state text stays on `--*-ink` over `--*-soft`.

### Sidebar and responsive navigation

- **768px and wider:** a collapsible left rail (15.5rem, or 4.5rem icon-only). Collapsed items show a flyout label, and `[` toggles it. Between 768 and 1023px it starts collapsed so content keeps room; a choice saved with the toggle always wins.
- **Under 768px:** the rail becomes a horizontal bar under the header. Items are 44px tall, the row keeps the current page centred in view, and its edges fade to show it scrolls. The header is only those two rows: the signed-in address moves into the role menu.
- **Under 640px:** the demo banner shortens to one line ("Demo session · No settlement."), because the sticky header is positioned by the banner's one-line height.
- **Under 520px:** the header shows only the brand mark, the "Jump to" button is icon-only (with an accessible name), and the workspace name is hidden, so the role switcher and Sign out always fit.
- Test navigation at 360, 390, 480, 768 and 1024px, including a late item such as Settings.

### Semantic colors for text

`--ok`, `--warn` and `--bad` are fills and marks only (dots, bars, tints). On white they measure 3.75, 3.0 and 4.42:1, so they fail AA as body text. Text and icons use the ink variants (`--ok-ink`, `--warn-ink`, `--bad-ink`, 7.3 to 9.2:1 on their soft tints).

### Console writing and states

- Show a reason as a sentence first. The machine code (`PROVIDER_NOT_VERIFIED`) is secondary, small and monospace, never the lead and never in approver-facing copy (`ReasonList`, `splitReason`).
- In compact request lists, the step line (`DecisionLine`) shows only on requests that are waiting, stopped or unconfirmed (`isCleanlySettled`); a cleanly settled row says so with its badges.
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

## Agents

The path is create, set spending rules, first request, and every surface says which step comes next. Landing is attention-first: when any agent is frozen, missing rules, waiting on approvals, near/at today's settled budget, or paused, a **Needs attention** spotlight (up to four rows with one CTA each) sits above the toolbar; the full fleet stays below. `PageHeader.next` carries the payable summary and a **Show who** control that scrolls to the spotlight. The list has two views, switched with `ViewSwitch` and remembered in the browser. Cards (the default) are calm ID cards: a flat header band with the agent's emblem, name and badges, then every money fact on the front. A footer holds network and last-changed date beside the one state action; the whole card opens the agent, so there is no separate "Open" control. "New agent" is the page's only solid button: "Set spending rules" on cards and in the spotlight is outlined. A healthy agent's band takes its emblem tint; needs rules is amber, paused slate, frozen rose, revoked grey, and words always say the same thing. This is the one place cards carry a coloured band; side borders stay banned. List is one compact row per agent with the same status, limits, today's settled amount and its 80% warning, waiting approvals and actions. "Settled today" is display arithmetic over settled payments; never present it as the remaining budget, because the backend also counts held money.

The default order is needs attention first (frozen, needs rules, paused), and it holds still while someone acts on a card. Both views show 12 agents to a page, with `Pagination` below the list when there is more than one page; search, filter, sort and creating an agent return to page 1, and changing page moves focus and scroll to the top of the list. Search, filters, sort and page live in the address, and "All agents" on an agent page returns to the last view. The filter bar is search, status chips, needs-rules, sort and view; on phones everything except search sits behind "Filters", which counts what is applied. "Unknown" rules are never counted as missing. Waiting approvals show on the item with a link to that agent's queue (`/approvals?agent=<id>`). Pause and resume are on the item; revoke lives only on the agent page, beside pause and freeze, with the difference written out. An empty fleet keeps the inline create panel and How it works guide; with agents present, create opens the shared centered `Modal`, and How it works is toggle-only. A new agent slides in first, rings twice, shows a success notice with **Set spending rules** (`/policies?agent=<id>`), and that modal links back.

Emblems (`src/features/agents/AgentEmblem.tsx`) are six flat geometric shapes in brand tints, derived from the agent ID: identity only, never status, rank or rarity, and never faces. Spot illustrations (`src/features/agents/AgentArt.tsx`) share one 120×88 frame, 2px indigo line and flat brand tints, and never draw AERI. Use them where they explain a step (the guide, the setup card, the create form, no-match); at most one explanatory block per screen carries art, apart from the three-step guide.

## Budgets

The page is named "Budgets" (nav label Budgets; the URL stays `/policies`; a saved change is a "policy version"). It is spreadsheet-only: one dense grid row per agent so a fleet's limits can be scanned and compared at a glance. There is no Cards/List `ViewSwitch` on this page and no stored view preference; Agents keeps its own views. A compact header keeps the grid near the top; there is no counts strip. When agents need attention, the header's "Your move" line offers Show them (attention filter) and still says "need spending rules", the domain language shared with Agents. The grid sorts agents that need attention first and shows 12 agents to a page, with `Pagination` ("Budgets pages") below when there is more than one page; search, filter and sort return to page 1, changing page moves focus and scroll to the top of the list, and page lives in the address with the other query state. A row someone has just acted on stays on screen by following them onto the page that still lists them. A row carries one status badge, version · asset · network, and the three limit amounts (asset shown once in the meta); an agent without rules uses a soft warn tint, says it has no budget until rules are set, and offers "Set rules", which opens the shared centered `PolicyModal` straight into the form. The `?agent=<id>` deep link from Agents opens that same modal.

The modal reads top to bottom: agent name in the header with Close / View agent, then badges and version, the one action, where a single payment lands, the remaining rules, then folded detail. Why a person cannot edit is stated exactly: "revoked" and "your role" are different messages. Publishing is always two steps with a compact Limits → Review progress: enter limits (live payment-limit strip when amounts are valid), then review (current and new amounts, asset, network, where payments land, rules carried over, when it takes effect). Action buttons stick to the bottom of the modal while scrolling. The browser checks amount format and decides only whether the payment-limit strip can be drawn; it never decides whether limits are acceptable.

The review reads the carried rules from the request that will be sent, including those the rest of the panel does not show (monthly budget, both provider lists, every asset and network, start date). While a publish is in flight the modal stays open. "The active version is unchanged" appears only when the API refused the publish; after a timeout, lost connection or server error the form closes, the rules reload, and the message says the outcome is unconfirmed. A row someone has just acted on stays listed even if sorting moves it past the page.

## Sign in and sign up

Cinematic split as **one continuous shell** inside `.auth-frame` (not two floating cards): shared outer border, radius, and height. The character stage leads (~57% width on desktop); the form is the frosted left/right dock (~43%), joined with a straight mid edge. On phones the same frame stacks form over stage with no gutter. No nested card-in-card chrome. Colours stay on brand tokens only. Sign in: AERI opal blue, cyan/periwinkle sky, form left. Sign up: AERI lilac sky, form right. Stage keeps a quiet light-leak toward the dock and an eyebrow above the welcome line — no sparkle field. AERI's decision colours do not change with the tone.

Switching is the auth signature moment (~900ms cover on desktop): the pane softens and shrinks, a light flare blooms, AERI anticipates then completes a full spin while pearls scatter, a liquid clip-path flood carries the stage across the form with triple ripples, the sky tone blooms, then the stage ebbs and the new sheet rises through blur. On phones and tablets the stage blooms upward over the form instead. Reduced motion skips the flight and navigates immediately. Workspace name and email carry across the switch; the password never does.

The stage carries AERI and a short line that reacts to form focus, password visibility, errors, and a tap on the mascot. A form error always outranks play.

Auth mode is exclusive (`oidc` | `demo` | `refuse`) and must feel different visually, not by labelling the mode. Do not put “SSO”, “Organization SSO”, “Demo session”, or env/setup instructions on the visitor-facing sheet. Differentiation is colour and structure: cool ice/indigo for OIDC, warm amber wash/switch/sheet for demo. Product decision: production identity is portable OIDC (IdP redirect is intentional); local cinematic forms are demo-only. Non-prod `AEGORA_FORCE_DEMO=1` keeps OIDC_* configured while showing the demo sheets for craft — see `aegora-docs` ADR-0012 and `aegora-docs/engineering/AUTH0_LOCAL_OIDC.md`.

OIDC (`AuthOidcPanel`): one path only — no Sign in / Create switch and `/signup` redirects to `/login`. Sheet stays typographic and spare (**no sheet kicker** — title carries weight) → short rule → short lede, one flat Sign in (`.auth-cta--primary`) with a trailing orb arrow (button-in-button, still flat indigo fill), then a left-aligned trust pair: soft hint “Aegora never receives your password” and one quiet footnote that policy decides payments after return. Stage copy is distinct from the sheet (“Policy first / Then settle”; caption about rules holding). Extra air between header and CTA. Frosted dock is lighter so the stage reads as the hero. No step list and no ALLOW / REVIEW / BLOCK chips on OIDC (those remain on the demo sheet only). IdP methods stay on Auth0 Universal Login — brand that page with indigo/ice per `aegora-docs/engineering/AUTH0_LOCAL_OIDC.md`. Wordmark sits in the form column above the sheet (no theme dock, no Home link, no sheet brand-mark tile). Auth display copy stays formal and avoids em dashes.

Demo (`AuthForm`): Sign in ↔ Sign up switch, warm amber pane, kicker → title → short rule → lede. Sign up adds a three-step guide with selective SVG icons in circular seals (name workspace → add sign-in → open console), a workspace field hint, and a soft trust line with a tiny lock mark that the demo session does not settle live funds. Sign in keeps Forgot? on the password label row and the same trust line. Flat amber primary CTA, then secondary **Continue with a demo workspace** and decision chips. Workspace name and email sync across the switch; password never does. After logout, `AuthStatusFlash` shows a brief status with a quiet session-end seal (not a sticky Notice) and clears `?signedOut=1`. Misconfigured production (refuse) stays short: title, one recovery line, home.

**Stage atmosphere:** shared `scene-horizon` / `scene-aurora` primitives, dual orbit rings (lower opacity), policy-ring labels (Request / Policy / Evidence), a present vignette, and a stronger light-leak toward the dock. Pearls use a slightly larger idle drift (`data-drift` a/b/c). No sparkle field; no sheet hero-icon tiles. Auth icons stay selective: circular seals for sequence steps, inline lock on trust lines, never decorative Lucide rows. Page wash uses drifting ambient blobs. Colours stay on brand ice / cyan / lilac / indigo — not generic purple.

**Theme CTAs:** Same flat language as `Button.tsx`. Light/dark primary uses `--brand-fill` / `--brand-on-fill` (demo: `--warn-ink` / `--warn`). Secondary demo continue uses `--surface` with the quiet 1px shadow — not a frosted gradient pill.

## Motion and access

Use existing ease cubic-bezier(0.16,1,0.3,1), 160–250ms interaction changes. Hero motion stops with user pause, reduced motion, hidden document and offscreen scene. Semantic links/buttons/forms, visible focus, labelled tables and state text. Browser selection uses lilac/indigo; input caret and focus use brand colors.

## Product truth

No invented metrics, certifications, customers or live payment claims. Public decision labels are ALLOW / REVIEW / BLOCK only. Demonstration evidence is local illustrative data, never a blockchain receipt. x402 explanations are conceptual integration architecture, not a fabricated SDK. Canonical product docs live in aegora-docs.
