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
| brand-cyan | #a4e8f6 | Brand accent, focus and the mascot's moods. Never a success colour |
| brand-muted | #526492 | Secondary light-surface text |
| marketing-muted | #526492 | Secondary dark-surface text |

Keep decision labels alongside semantic colors: ALLOW (deep teal-green `--ok` #127562 on every surface), REVIEW (amber), BLOCK (rose). Labels never depend on color or mascot expression.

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
| `Modal` | Centered focused panel on native `<dialog>`; used for Spending rules view/edit; one eased entrance, honours reduced motion |
| `FigureStrip` | Quiet one-line counts above a list; no big stat cards. Shown only when the list has rows. Used on the catalog in place of the dark `HeroSummary` panel. Skip it when the filter chips already carry the counts, as on Spending rules |
| `Monogram` | Initial tile for a provider or agent, always beside its name |
| `StatusBadge` | The only status language: dot plus word in a chip. Do not invent dot-only or colour-only variants |

No coloured left or side borders on cards or rows; status is a badge and words.

### Buttons are flat everywhere

`Button.tsx` is the source: solid fills, no gradient, no inner highlight, no glow, no hover shimmer. The same on the console, auth and marketing (the landing's pill call-to-action and the auth sign-in buttons are flat indigo too). Boldness on the landing comes from scale, the mascot and the scene, not from button gloss.

| Variant | Fill (hover) | Token |
| --- | --- | --- |
| primary | #192b78 (hover token) | `--brand-indigo`, `--brand-indigo-hover` |
| approve | #127562 (#0e6352) | `--approve`, `--approve-hover` (global `:root` tokens) |
| dangerSolid | #b3283a (hover `--bad-ink`) | `--danger-solid` |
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

Emblems (`features/agents/AgentEmblem.tsx`) are six flat geometric shapes in brand tints, derived from the agent ID: identity only, never status, rank or rarity, and never faces. Spot illustrations (`features/agents/AgentArt.tsx`) share one 120×88 frame, 2px indigo line and flat brand tints, and never draw AERI. Use them where they explain a step (the guide, the setup card, the create form, no-match); at most one explanatory block per screen carries art, apart from the three-step guide.

## Spending rules

The page is named "Spending rules" (the URL stays `/policies`; a saved change is a "policy version"). A compact header keeps agents near the top; there is no counts strip. When agents need attention, the header's "Your move" line offers Show them (attention filter). The list sorts agents that need attention first and shows 12 agents to a page, with `Pagination` below when there is more than one page; search, filter and sort return to page 1, changing page moves focus and scroll to the top of the list, and page lives in the address with the other query state. A row someone has just acted on stays on screen by following them onto the page that still lists them. A row carries one status badge, version · asset · network, and the three limit amounts (asset shown once in the meta); an agent without rules uses a soft warn tint, says it has no budget until rules are set, and offers "Set rules", which opens the centered modal straight into the form.

The modal reads top to bottom: agent name in the header with Close / View agent, then badges and version, the one action, where a single payment lands, the remaining rules, then folded detail. Why a person cannot edit is stated exactly: "revoked" and "your role" are different messages. Publishing is always two steps with a compact Limits → Review progress: enter limits (live payment-limit strip when amounts are valid), then review (current and new amounts, asset, network, where payments land, rules carried over, when it takes effect). Action buttons stick to the bottom of the modal while scrolling. The browser checks amount format and decides only whether the payment-limit strip can be drawn; it never decides whether limits are acceptable.

The review reads the carried rules from the request that will be sent, including those the rest of the panel does not show (monthly budget, both provider lists, every asset and network, start date). While a publish is in flight the modal stays open. "The active version is unchanged" appears only when the API refused the publish; after a timeout, lost connection or server error the form closes, the rules reload, and the message says the outcome is unconfirmed. A row someone has just acted on stays listed even if sorting moves it past the page.

## Spending rules

The page is named "Spending rules" (the URL stays `/policies`; a saved change is a "policy version"). A compact header keeps agents near the top; there is no counts strip. The list sorts agents that need attention first. A row carries one status badge, the version and network, and the three limits with their asset; an agent without rules says so and offers "Set rules", which opens straight into the form.

The drawer reads top to bottom: agent and version, the one action, where a single payment lands, the remaining rules, then folded detail. Why a person cannot edit is stated exactly: "revoked" and "your role" are different messages. Publishing is always two steps, enter limits then review (current and new amounts, asset, network, where payments land, rules carried over, when it takes effect). The browser checks amount format and decides only whether the payment-limit strip can be drawn; it never decides whether limits are acceptable.

The review reads the carried rules from the request that will be sent, including those the rest of the panel does not show (monthly budget, both provider lists, every asset and network, start date). While a publish is in flight the drawer stays open. "The active version is unchanged" appears only when the API refused the publish; after a timeout, lost connection or server error the form closes, the rules reload, and the message says the outcome is unconfirmed. A row someone has just acted on stays listed even if sorting moves it past the page.

## Spending rules

The page is named "Spending rules" (the URL stays `/policies`; a saved change is a "policy version"). A compact header keeps agents near the top; there is no counts strip. The list sorts agents that need attention first. A row carries one status badge, the version and network, and the three limits with their asset; an agent without rules says so and offers "Set rules", which opens straight into the form.

The drawer reads top to bottom: agent and version, the one action, where a single payment lands, the remaining rules, then folded detail. Why a person cannot edit is stated exactly: "revoked" and "your role" are different messages. Publishing is always two steps, enter limits then review (current and new amounts, asset, network, where payments land, rules carried over, when it takes effect). The browser checks amount format and decides only whether the payment-limit strip can be drawn; it never decides whether limits are acceptable.

The review reads the carried rules from the request that will be sent, including those the rest of the panel does not show (monthly budget, both provider lists, every asset and network, start date). While a publish is in flight the drawer stays open. "The active version is unchanged" appears only when the API refused the publish; after a timeout, lost connection or server error the form closes, the rules reload, and the message says the outcome is unconfirmed. A row someone has just acted on stays listed even if sorting moves it past the page.

## Sign in and sign up

One frame, two tones, joined by a two-option indigo switch. Colours come from brand tokens only. Sign in: AERI opal blue, a cyan and periwinkle sky, form on the left. Sign up: AERI lilac, a lilac sky, form on the right (side-by-side layouts only). AERI's decision colours do not change with the tone.

Switching is a signature transition: the stage floods the frame (520ms), AERI spins once and changes colour while the new sky blooms behind it, then the stage drains to the opposite side and the new form rises in row by row. The route changes while the form is covered. Phones, tablets and reduced motion skip the flood. Workspace name and email carry across the switch; the password never does.

The stage carries AERI and a short line that reacts to form focus, password visibility, errors, and a tap on the mascot. A form error always outranks play.

## Motion and access

Use existing ease cubic-bezier(0.16,1,0.3,1), 160–250ms interaction changes. Hero motion stops with user pause, reduced motion, hidden document and offscreen scene. Semantic links/buttons/forms, visible focus, labelled tables and state text. Browser selection uses lilac/indigo; input caret and focus use brand colors.

## Product truth

No invented metrics, certifications, customers or live payment claims. Public decision labels are ALLOW / REVIEW / BLOCK only. Demonstration evidence is local illustrative data, never a blockchain receipt. x402 explanations are conceptual integration architecture, not a fabricated SDK. Canonical product docs live in aegora-docs.
