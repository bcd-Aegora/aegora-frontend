# Provider reliability moves into the Service catalog

Date: 2026-11-12

## Goal

Trust & audit and the Service catalog overlap on one topic: provider reliability.
Move that topic into the catalog, where the allow/remove decision is made, and leave
the Trust page as a pure audit view.

Risk events and on-chain evidence do not move. They describe what happened to
agents and payments, not what is allowed, and have no link to catalog entries.

## Decisions

- Scope: only provider reliability moves (not the whole page, not cross-links only).
- Granularity: provider-level block in the service drawer. Two services from the
  same provider show the same numbers. Table rows are unchanged.

## Data

- `Service` gains `reliability?: ProviderReliability` (type already in
  `features/providers/types.ts`).
- Demo mode: a small helper in `features/providers` joins `PROVIDER_RELIABILITY`
  onto services by `providerName`. Unknown provider gives `undefined`.
- Live mode: `mapCatalogToServices` leaves `reliability` undefined. The API has no
  metrics yet and the browser must not invent them. The drawer shows an empty state,
  and the "Success rate" detail row shows "Not measured yet" instead of `—`.
- When the backend adds metrics, only `mapCatalogToServices` changes.

## Catalog UI

- New `ProviderReliabilityBlock` in `features/providers`. Input:
  `reliability: ProviderReliability | undefined`. Presentational only.
- `ServiceDrawer` places it after "Before you rely on this" and before the detail list.
- Success: verification and health badges, success bar, success rate, median
  response, paid requests, incident count ("No incidents recorded" /
  "N incident(s) recorded"), "Checked <UTC time>". Numbers are printed so colour is
  never the only signal.
- Empty: "Reliability appears here after this provider has been paid at least once."
- Read-only, so validation, permission and dependency failure states do not apply.
  Load failures stay with `ServicesPage`.

## Trust page

- Remove the Provider reliability section, the `PROVIDER_RELIABILITY` import, the
  unused status-style imports, and the `Metric` helper (it moves into the new block).
- Keeps Risk events and On-chain evidence, still labelled "Illustrative demo data".
- Rename "Trust & audit" to "Audit" in `DASHBOARD_NAV` and the page header. Route
  `/trust` and the proxy matcher stay unchanged.
- Update description and `next` hint to match (no mention of provider reliability).

## Links and search keywords that go stale

- Overview "degraded" alert: link to `/services?q=<ProviderName>` (catalog search
  matches provider name) instead of `/trust`. CTA text: "Review in catalog".
- Command palette keywords: `/trust` becomes "audit risk events evidence anchored";
  `/services` gains "reliability health success rate incidents".

## Provider studio

Not merged. It is the seller-side view (receiving wallet, incoming payments, hardcoded
to one demo provider), a different audience from the buyer-side catalog. Its small
"Services and prices" list overlaps the catalog; accepted as-is.

## Out of scope

- Per-service metrics and provider grouping in the table.
- Merging or changing Provider studio.
- Linking risk events back to the catalog (events carry no service id).
- Any change to permissions, the confirm-to-allow flow or API calls.

## Tests

The repo runs `node:test` on `src/**/*.test.ts` only (no DOM renderer), so logic is
kept in pure helpers in `features/providers/reliability.ts` and the component stays thin.

- `attachReliability`: match attaches, unknown provider is `undefined`, live-mapped
  rows have no `reliability`.
- `describeIncidents`: "No incidents recorded." / "1 incident recorded." /
  "N incidents recorded."
- `successBarWidth`: parses "99.4%" to 99.4, clamps 0-100, "—" gives 0.
- `DASHBOARD_NAV`: the `/trust` entry reads "Audit".
- `TrustPage` has no reliability section: checked by typecheck, lint and grep.

## Risk

Side-by-side comparison of all providers is lost. The table's health badge and
success rate remain for scanning, and the decision happens per service anyway.
