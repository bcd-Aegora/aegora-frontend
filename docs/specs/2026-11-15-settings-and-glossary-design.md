# Settings cleanup and glossary in the command palette

Date: 2026-11-15
Scope: second slice of project 3 (console redesign) in `2026-11-13-product-audit-and-ia-design.md` §4.10 Settings. Branch `feat/settings-roles` from `main`.

Already done elsewhere: "Who can do what" is generated from `ROLE_PERMISSIONS` through `describeRole`, so the audit's complaint about roles that do not exist no longer applies.

## 1. Goal

Settings shows only the workspace, the session and who can do what, in the flat console style, with an honest locked section for members. The glossary leaves Settings and is searchable from the command palette, where `Term` tooltips already cover in-place help.

## 2. Settings page

- Remove the "Plain-language glossary" section and the `next` prompt "Read the glossary below...". One-sentence description.
- Keep the workspace card, the details list (workspace id, signed in as, role) and the role table (still from `describeRole`).
- Add a locked "Members and invites" panel: states that managing members needs backend support that does not exist yet. No fake controls, no dates, no roadmap claims.
- Flat styling per spec §6: 12px panels, 1px borders, no frosted glass. Global `Card` and glass classes are not changed.
- The "Demo session" badge and the keys notice stay as they are.

## 3. Glossary in the palette

- Pure `searchGlossary(query, limit = 4)` in `src/lib/domain/searchGlossary.ts`: empty or whitespace query returns nothing; case-insensitive; term matches first, then meaning matches; capped at `limit`.
- The palette shows glossary results only when the query is non-empty, after page results. A result shows the term, a "Glossary" label and the meaning on a second line. Choosing one closes the palette and navigates nowhere; it performs no action.
- Page and attention results and the empty-palette view are unchanged. The "Nothing matches" message appears only when there are no page and no glossary results.
- The input's accessible name changes to "Search pages and glossary". Keyboard behaviour (arrows, Enter, Esc) is unchanged; options keep `role="option"` and unique ids.
- `GLOSSARY` stays the single source for `Term` tooltips and the palette.

## 4. States

Settings needs no API: session data only. Palette: no query, query with page matches, glossary matches only, both, none.

## 5. Units

| Unit | Responsibility |
|---|---|
| `lib/domain/searchGlossary.ts` (+ test) | Pure glossary search |
| `dashboard/CommandPalette.tsx` | Glossary results |
| `dashboard/SettingsPage.tsx` | Flat page, locked members, no glossary |

## 6. Testing

- Unit: `searchGlossary` (empty, whitespace, term match, meaning match, order, case, no match, limit).
- Existing suite, typecheck, lint, build.
- Browser, demo mode (Settings needs no API): palette finds "policy" and shows its meaning, Enter closes without navigating, Esc closes, Settings has no glossary and shows the locked members panel, layouts hold at 390px.

## 7. Out of scope

Test tab, version diff, global visual sweep, landing page, real member management, a standalone glossary page.
