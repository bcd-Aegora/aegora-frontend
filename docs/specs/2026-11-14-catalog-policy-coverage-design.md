# Catalog policy coverage: stop claiming what the API did not say

Date: 2026-11-14
Scope: follow-up from the Register a service slice (deferred item M-c).

## Problem
`mapCatalog.ts` set `coveredByPolicy: true` for every live row, so the drawer said "Covered by an active policy" and the "allowed but uncovered" warnings could never appear. The claim was invented in the browser.

## Decision
Policy coverage is per agent and decided by the backend per payment, so the browser does not compute it (AGENTS.md). Live rows leave `coveredByPolicy` undefined (unknown).

- `Service.coveredByPolicy` becomes optional; undefined means unknown. Demo data keeps explicit true/false.
- `isUncovered(service)` is `allowed && coveredByPolicy === false`; unknown is never uncovered. `needsAttention`, the row badge, the page warning and the drawer reason all use it.
- Drawer "Policy coverage" shows "Decided per payment by each agent's Spending rules" when unknown.

## Out of scope
Per-agent category coverage (would duplicate backend policy logic and add fetching).

## Testing
Unit: `isUncovered` with unknown/false/not-allowed; live mapping leaves coverage undefined and is not flagged.
