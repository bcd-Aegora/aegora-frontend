# Service audit trail

Date: 2026-11-25
Scope: follow-up to `2026-11-23-edit-service-details-design.md` (which left "audit fields" out). Two phases: backend first (`aegora-backend`), then frontend (`aegora-frontend`).

## 1. Goal

Anyone who can see a service in the catalog can see its history: who registered it, who renamed it or changed its category, and who paused or resumed it, with times and the old and new values.

## 2. Decisions

| Question | Decision |
| --- | --- |
| How much history | Append-only change log (not just "last edited by" columns), so earlier values are never lost. |
| Which actions | Service lifecycle only: register, edit name or category, pause, resume. Providers and other entities are out of scope. |
| Who can read | Every role with `providers:read` (no new permission). |
| Existing services | No backfill. They show an empty history until the first new action. No invented rows. |
| How events are written | In the same database transaction as the change, inside the repository. |
| Actor shown | The raw `userSubject` (for example `user_admin`). No display-name lookup in v1. |

Rejected: writing the event in a second call after the change (not atomic, so a change could exist with no record); a database trigger (cannot see the application user, so it cannot record the actor).

## 3. Backend (phase 1)

### Data

New Prisma model `ServiceAuditEvent`, table `service_audit_events`:

- `id` (cuid), `workspaceId`, `serviceId`, `action`, `actorSubject`, `changes` (Json, optional), `createdAt` (default now).
- Index on `(workspaceId, serviceId, createdAt)`. Foreign key to `paid_services`, `onDelete: Cascade`.
- Enum `ServiceAuditAction`: `REGISTERED`, `UPDATED`, `PAUSED`, `RESUMED`.
- `changes`: `REGISTERED` stores `{ name, category }`; `UPDATED` stores `{ name?: {from, to}, category?: {from, to} }` with only the fields that actually changed; `PAUSED` and `RESUMED` store null. `payTo`, `network` and `externalKey` are never written to `changes`.
- The migration only creates the table and enum.
- The table is append-only: no update or delete code path exists.

### Writes

- `createService`, `updateServiceDetails` and `setServiceStatus` on the `ProviderRepository` port take an `actorSubject`. `ProvidersService` passes `command.userSubject`.
- The Prisma repository runs the service change and the event insert in one `$transaction`. The in-memory repository mirrors the behaviour.
- No-op changes write no event: an edit whose values equal the current ones, and a pause of an already paused service (or resume of an active one). The request still succeeds and returns the unchanged service.

### Read

`GET /v1/services/{serviceId}/history`

- Returns `{ events: [{ id, action, actorSubject, changes, createdAt }] }`, newest first, at most 100 events. No paging in v1.
- Guarded by `PROVIDERS_READ`. A service outside the caller's workspace returns 404 `SERVICE_NOT_FOUND`.
- OpenAPI is regenerated and synced into the frontend with `npm run openapi:sync`.

### Tests

- Unit: each action writes exactly one event with the right actor and changes; no-op edit and repeated pause write nothing; if the event insert fails the service change rolls back.
- e2e: viewer and reviewer roles can read history; another workspace's service returns 404; newest events come first.

## 4. Frontend (phase 2)

- `ApiClient.getServiceHistory(serviceId)` through the existing proxy (GET is already forwarded, no proxy change).
- `ServiceDrawer` gets a "History" section in live mode. It loads when the drawer opens and reloads after a save, pause or resume.
- Each row: what happened, who, when. Example: "Renamed 'Weather API' to 'Weather feed' · user_admin · 25 Nov 2026, 14:02". Shown for the four actions: Registered, Renamed or category changed, Paused, Resumed.
- States: loading; empty ("No history recorded yet. Changes made from now on will appear here.", since the backend does not expose when logging began); success; permission denied; dependency failure (retry button, drawer actions keep working).
- Demo mode shows no history section.
- Mapping from an event to display text lives in a pure `serviceHistory.ts` in the providers feature, with unit tests.

## 5. Out of scope

Provider events, a workspace-wide activity feed, paging or filtering, resolving subjects to display names, deleting or redacting events, and any backfill.
