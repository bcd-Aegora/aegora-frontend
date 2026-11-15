# Spending rules: plain-language summary and version diff

Date: 2026-11-15
Scope: third slice of project 3 in `2026-11-13-product-audit-and-ia-design.md` §4.4 (Version diff, Plain-language summary). The Test tab is a separate later slice. Branch `feat/policy-summary-and-diff` from `main`.

## 1. Goal

Anyone opening an agent's policy can read what its rules say in one paragraph and see exactly what each version changed, from data the page already loaded.

## 2. Why the Test tab is not here

Live preflight creates a real payment request (and a REVIEW result creates an approval), and the backend can only evaluate a published policy, not a draft. Testing a draft would mean recreating backend rules in the browser. That slice needs its own design.

## 3. Summary

Pure `describePolicy(rules: PolicyRules): string` in `src/features/policies/describePolicy.ts`. Built only from the display fields already on `PolicyRules`:

- "Allows payments up to {perTxMax} {asset} each and {dailyBudget} {asset} a day on {network}."
- the provider rule as a sentence ("Verified providers only." / "Deny: ..." / "Allow: ..." / "Any provider (no allow/deny list).")
- categories: "Any category." when `Any`, else "Categories: {categories}."
- velocity: "No velocity limit." when the field starts with "No", else "Limited to {velocityLimit}."
- "Payments above {approvalThreshold} {asset} are held for a person to review."
- expiry: a valid date gives "These rules stop applying on 31 Dec 2026." (UTC, `en-GB` day-month-year); an empty value gives "No expiry date."; an unparseable value is left out rather than guessed.

It describes what the rules say, not what the backend will do beyond them; the drawer adds "The backend decides each payment." Version 0 (no policy yet) shows no summary.

## 4. Diff

Pure `diffPolicyVersions(older, newer): RuleChange[]` in `src/features/policies/diffPolicyVersions.ts`, with `RuleChange = { key, label, before, after }`. Fields in this order: daily budget, per-payment max, review threshold (money fields shown with each version's own asset), asset, network, provider rule, categories, velocity limit, expiry (empty shows "No expiry", a date shows `31 Dec 2026`). Unchanged fields are omitted. Version metadata (note, publisher, hash) is not diffed.

`PolicyChanges` component renders it: heading "Changes from v{older}"; each change as a label with "{before} before, {after} now" (words, not only an arrow); no changes reads "No rule changes in this version (note only)."; no older version reads "First version."

## 5. Placement

In `PolicyCard` (used in the drawer): the summary sits under the limits for the current version; "Changes from v{previous}" follows it; each entry in Version history gets its own changes against the version before it, and the oldest says "First version". Nothing changes for version 0 or while editing.

## 6. States

No policy (v0): no summary, no diff. One version: "First version". No changes: the note-only message. Failed load: the existing retryable notice, unchanged.

## 7. Testing

Unit tests for both pure functions (each field, order, no change, asset change, missing and invalid expiry). Existing suite, typecheck, lint. Browser, demo mode: ResearchBot's three versions show a summary, changes from v2, and per-version changes in the history.

## 8. Out of scope

Test tab, draft evaluation, compare-any-two-versions picker, diffing metadata.
