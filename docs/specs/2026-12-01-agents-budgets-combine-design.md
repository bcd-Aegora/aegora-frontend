# Agents home + Budgets spreadsheet

Date: 2026-12-01

## Goal

Make spending rules feel owned by the agent (not a second Agents list), remove duplicate Cards/List UI, and keep a dedicated fleet **budget spreadsheet** for scanning money limits — without changing publish semantics, API contracts, or RBAC.

## Problem

- Agents and Spending rules both show the same agents with overlapping “needs rules” / limits UI.
- Operators bounce between two Control nav items that share one mental model.
- Spending rules already loads per agent and opens `PolicyModal`; the page shape (Cards/List) duplicates Agents instead of serving finance scan.

## Ambition

**Medium.** Keep `/policies` as the fleet money route (rename in nav). Rewrite its body as a spreadsheet. Open `PolicyModal` from Agents and from Budgets. No backend changes.

## Decisions

| Topic | Choice |
| --- | --- |
| Agent home | Agents remains create / lifecycle / attention / short rules summary |
| Fleet money surface | Evolve `/policies` into **Budgets** spreadsheet (not Cards/List) |
| Nav label | Replace “Spending rules” with **Budgets** (href stays `/policies`) |
| Edit / publish | Shared `PolicyModal` only; no inline cell editing |
| Deep links | `/policies?agent=` opens Budgets and auto-opens that agent’s modal |
| Agents “Set rules” | Primary CTAs on Agents open `PolicyModal` in place (no navigation). `rulesHref` stays `/policies?agent=` for shareable / attention links that should land on Budgets + modal |
| Permissions | Unchanged: `policies:read` / `policies:write` for Budgets; Agents permissions unchanged |
| Out of scope | API/schema changes, RBAC matrix changes, merging both into one page, Budgets Cards/List twin, inline spreadsheet edit |

## Information architecture

| Surface | Job |
| --- | --- |
| **Agents** (`/agents`) | People and lifecycle; short rules summary; Set / View rules opens modal |
| **Budgets** (`/policies`) | Dense table of limits across the fleet; row action opens same modal |
| **`PolicyModal`** | Only place to set, review, and publish rules (two-step publish unchanged) |

## Agents changes

1. Keep existing Cards/List, create modal, attention spotlight, filters, pagination.
2. Primary **Set rules** / **View rules** buttons on the Agents list open `PolicyModal` in place (gated by existing `policies:read` / `policies:write` UX checks).
3. Post-create success uses the same in-place modal open when possible; a secondary link may still use `rulesHref` → Budgets + `?agent=`.
4. Keep the short rules summary on rows/cards (agent-owned signal); Budgets is for comparing numbers across the fleet.
5. Spotlight / external “go set rules” links that today use `rulesHref` keep landing on Budgets with modal open — that is intentional for the numbers surface.

## Budgets spreadsheet

1. **Nav:** Control group item label **Budgets**, `href: /policies`, same `policies:read` gate.
2. **Layout:** Spreadsheet only — retire Cards/List and `ViewSwitch` on this page.
3. **Columns:** Agent · Status · Daily · Per-pay · Review · Asset/network · Version/hash · Action (View / Set rules / Retry).
4. **Toolbar:** Keep search, status chips, needs-attention, sort (including budget / attention), pagination (`PAGE_SIZE` unchanged unless density clearly needs a bump — default keep 12).
5. **Row behaviour:** Click / keyboard / action opens `PolicyModal` with the same `edit` rules as today (no rules + can write → form; otherwise view).
6. **Empty:** No agents → point to Agents; no filter match → clear filters.
7. **Copy:** Page title **Budgets**; description stresses fleet limits, not “another agent list.” Update empty / attention strings accordingly. Glossary/nav tests that assert the old label must follow.

## Deep links and redirects

- Route path remains `/policies` (avoid churn in proxy, bookmarks, and tests); product language is Budgets.
- `parseOpenAgent` / `?agent=` keeps auto-opening the modal after the row is listed.
- In-list Agents buttons → in-place modal. `rulesHref` / shareable links → Budgets + modal. Both end in `PolicyModal` with the correct agent and edit mode.
- Do not add a second route alias unless tests or docs strongly need `/budgets` — YAGNI: one path.

## Module boundaries

- Keep publish/draft/mapping/listing helpers under `features/policies`.
- Agents page may import `PolicyModal` and the minimum open/publish wiring; do not duplicate policy domain rules in the browser.
- Remove or stop using Budgets Cards/List components (`PolicyTile`, policy view preference) once the spreadsheet ships; prefer delete over dead feature flags.

## How we know

- Unit tests: nav label, listing/query helpers, `?agent=` open behaviour, Agents CTAs that open modal (or link contract if link retained).
- Typecheck + eslint on touched files.
- Manual: Agents Set rules → modal without leaving; Budgets table scans limits; publish still two-step; deep link `/policies?agent=` opens the right agent; role without `policies:write` can view but not edit.

## Key terms

- **Budgets** — fleet spreadsheet of spending limits (former Spending rules page body).
- **PolicyModal** — shared centered dialog for view / edit / review / publish of one agent’s rules.
