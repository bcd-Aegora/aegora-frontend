# Edit service details

Date: 2026-11-23
Scope: follow-up to `2026-11-14-register-a-service-design.md` (section 9 left "editing or deleting services" out). Two phases: backend first (`aegora-backend`), then frontend (`aegora-frontend`).

## 1. Goal

A person with `providers:write` can correct a service's display name and category after registering it. The pay-to address, network and external key can never be edited. If the pay-to address is wrong, the fix is to pause the service and register a new one.

## 2. What exists

- The backend has create and list for providers and services, and pause and resume for services. It has no update route.
- Pause and resume go through `ProvidersService.setServiceStatus`, gated by `PROVIDERS_WRITE`, and return `SERVICE_NOT_FOUND` (404) when the service is not in the caller's workspace.
- Settlement (`resolveActivePayTo`) and preflight trust (`resolveProviderTrust`) read only `payTo`, `status` and `externalKey` from a service.

## 3. Decision: locked fields

`payTo`, `network` and `externalKey` are immutable after creation.

- `payTo` decides where real money goes. Changing it should be a deliberate act with a new service id and a clean audit trail, not an in-place edit.
- `externalKey` is the id agents send as `paymentRequest.providerId`. Renaming it would silently break agents.
- Rejected alternative: editable `payTo` that auto-pauses the service. It is convenient, but receipts and audit rows would point at an address the service no longer has.

## 4. Backend (phase 1, `aegora-backend`)

`PATCH /v1/services/{serviceId}` with body `{ name?: string, category?: string | null }`.

- Validation matches the backend's existing create DTO: name 1 to 120 characters, category at most 64, and `category: null` clears it. At least one field must be present, otherwise 400 `VALIDATION_ERROR`. The frontend form is stricter for UX (name 2 to 80, the same rule as registering) and the backend stays authoritative. Unknown fields (including `payTo`, `network`, `externalKey`) are rejected by the DTO whitelist so a client cannot sneak a locked field through.
- `ProvidersService.updateService` asserts `PROVIDERS_WRITE`, calls a new repository port method `updateServiceDetails(workspaceId, serviceId, patch)`, and throws `SERVICE_NOT_FOUND` (404) when nothing matches.
- The repository method is implemented in the in-memory and Prisma repositories and touches only `name` and `category`. No migration, both columns exist.
- Pause state is unchanged by an edit. Settlement and preflight code is not modified.
- Tests: permission denied, not found (including another workspace's service), rename succeeds, category can be cleared, empty body rejected, locked fields rejected, `status` and `payTo` unchanged after an edit.
- The OpenAPI file is regenerated and synced into the frontend with `npm run openapi:sync`.

## 5. Frontend (phase 2, `aegora-frontend`)

- `ServiceDrawer` gets an "Edit details" button, shown in live mode only and only when the role has `providers:write` (UX only; the backend decides).
- The button opens an inline form with Service name and Category. Pay-to address, network and external key stay visible as read-only text with the line: "To change the pay-to address, pause this service and register a new one."
- Name and category checks reuse the rules in `validateServiceDraft`, extracted so the register form and the edit form share them.
- The `/api/aegora` proxy route currently exports only `GET` and `POST`, so it must also export `PATCH` or the browser call would fail with 405.
- Save calls a new `updateService` method on the typed client (sending only the fields that changed), then updates the row in the catalog without a full reload. Cancel discards changes.
- States: saving (button disabled, guard against double submit), validation failure (per-field errors), permission denied and not found (backend message shown, form kept), dependency failure (retryable warning, values kept), success (confirmation text). Demo mode shows no edit control.
- Tests: the shared validator, and the mapping of the update response into the catalog row.

## 6. Order of work

1. Backend branch from the current `chore/backend-scaffold` state, leaving its uncommitted files untouched. Implement, test, regenerate OpenAPI.
2. Frontend branch from `main`. Sync OpenAPI, build the edit form.

## 7. Out of scope

Editing providers (name, verification), deleting services or providers, audit fields such as "registered by" and "registered at", price and asset fields, editing `payTo` in any form.
