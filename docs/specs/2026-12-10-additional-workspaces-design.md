# Creating additional workspaces, with a per-owner limit

Date: 2026-12-10 · Status: approved design · Repos: aegora-frontend, aegora-backend

## Problem

- An owner who already has a workspace creates another from a small popup in the topbar workspace menu. Unlike the first-workspace screen it has no context or preview, it jumps to "2 of 2" without showing step 1, and it has no clear cancel. Nobody looks for it there: people check Settings first.
- `POST /v1/workspaces` has no limit. Any signed-in user can create unlimited workspaces (double clicks, bugs, scripts).

## Decisions

- **Limit:** 10 owned workspaces per person by default, set by backend env `WORKSPACE_LIMIT_PER_OWNER` (1–9999).
- **What counts:** memberships where the caller is `OWNER`. Workspaces joined by invite do not count.
- **At the limit:** "You own 10 workspaces, the most allowed. Contact support to raise the limit."
- **Entry points:** workspace menu, Ctrl K command, a link in Settings. All open one full page, `/workspaces/new`.

## Backend

### Enforcement (`MembershipsService.createWorkspace`)
Inside the existing transaction, before creating anything:
1. Take `pg_advisory_xact_lock(hashtext('workspace-create:' || subject))`, the same pattern as the budget adapter. Two concurrent creates by one person run one after the other.
2. Count `workspaceMembership` rows with `{ userSubject, role: OWNER }`.
3. If `count >= limit`, throw `AppError(WORKSPACE_LIMIT_REACHED, "You own N workspaces, the most allowed. Contact support to raise the limit.", 409)`. Nothing is created.

### Quota endpoint
`GET /v1/workspaces/quota` → `WorkspaceQuotaDto { owned: number; limit: number }` for the caller. It needs no workspace header, like `GET /v1/workspaces`.

### Wiring
- `ErrorCodes.WORKSPACE_LIMIT_REACHED`.
- Env `WORKSPACE_LIMIT_PER_OWNER` is validated as a whole number from 1 to 9999. The module provides it as an injection token, and the service defaults to 10 when it is absent (unit tests).
- OpenAPI updated; the frontend's generated schema is regenerated.

### Not touched
The uncommitted "invite by email only" changes in `add-member.dto.ts`, `addMember`, the controller summary and their tests stay exactly as they are.

## Frontend

### `/workspaces/new` (new, protected, unlisted)
- Signed out → `/login?next=/workspaces/new`. No workspace yet → `/overview` (the first-workspace screen). Demo (non-OIDC) session → `/overview`.
- Uses `SetupFrame` step 1 with the `WorkspacePreview` aside.
- **Title:** "Create another workspace".
- **Lede:** "A separate workspace has its own agents, spending rules, approvals and team. {current} stays as it is, and you can switch between them from the workspace menu."
- **Footer:** "Cancel" (secondary) back to `/overview`.
- Shows "You own N of 10 workspaces." under the form. At the limit, the limit message replaces the form, with "Back to {current}".
- On success: `/welcome` (step 2), as today.

### Shared form
`features/onboarding/CreateWorkspaceForm.tsx` holds the name field, validation, the suggestion link, the server error and the submit button. `NoWorkspaceEmpty` and `/workspaces/new` both use it.

### Error mapping
`createWorkspaceAction` returns the API's message when the code is `WORKSPACE_LIMIT_REACHED`, so the user sees the limit text, not a generic error.

### Entry points
- **WorkspaceMenu:**
  - "+ Create workspace…" becomes a link to `/workspaces/new`; the inline popup form is removed.
  - Each workspace shows the caller's role (Owner, Admin, Developer, Reviewer).
  - The footer shows "You own N of L workspaces."
  - At the limit the create item is disabled, with "Limit reached".
- **Command palette (OIDC only):** "Create workspace", with keywords "new workspace add team organization".
- **Settings, workspace card (OIDC only):** "Need a separate team or budget? Create another workspace →".

### Members page
Remove the "Advanced: add by IdP subject" field and the `userSubject` request field, to match the backend change.

## Tests

### Backend (jest)
- Create succeeds under the limit.
- At the limit it throws `WORKSPACE_LIMIT_REACHED` (409) and creates nothing.
- Invited (non-owner) memberships do not count.
- The configured limit is honoured.
- Quota returns owned and limit.
- Env validation rejects `0` and `abc`.

### Frontend (node:test)
- `/workspaces/new` is protected and unlisted.
- Workspace role labels.
- Quota text and the at-limit state.
- The Ctrl K command appears only for OIDC.

### Both repos
Full test, typecheck, lint and build. Then a browser check: create from the menu, Cancel, open from Settings and Ctrl K, and see the count.
