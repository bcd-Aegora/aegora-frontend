# Create Your Workspace — Invite-Aware Arrival & Identity Guardrail

Date: 2026-12-09  
Scope: `aegora-frontend` (`NoWorkspaceEmpty`, `inviteMessage`)

## Problem

When a workspace owner invites a teammate by email (manually via `Settings → Members` or via the ADR-0013 Mailgun invite email), membership binds automatically on first sign-in only when the OIDC `email` claim matches the invited address. If the invitee signs in with a different email (for example, a personal Gmail instead of their work address), they have zero memberships and land on `NoWorkspaceEmpty` (**Create your workspace**).

Because the workspace-name input is auto-focused and **Expecting an invite?** sits below it, hurried invitees can type their team's workspace name and accidentally create a separate empty workspace instead of switching accounts.

## Goal

Prevent invited users from accidentally creating duplicate workspaces while keeping the 1-step creation flow fast for users genuinely starting a new workspace. No backend schema changes and no invite tokens in URLs (consistent with ADR-0013).

## Design

### 1. URL Contract (`invited=1`)

- `inviteMessage()` in `src/features/settings/inviteMessage.ts` appends `next=/overview?invited=1` to the sign-in URL (preserving any existing query parameters on `signInUrl` safely).
- `invited=1` is a pure UI hint—never an authorization token or secret.
- After OIDC callback, if the user's email matches a pending membership, `/overview` loads the workspace directly and `NoWorkspaceEmpty` is never shown.
- If the user's email does not match (zero memberships), `NoWorkspaceEmpty` detects `invited=1` via `useSearchParams()` (wrapped in a small pure helper `isInviteArrival(value: string | null): boolean`) and renders **Invite-first mode**.

### 2. Default Mode (normal arrival, no `invited=1`)

- Keeps the single-column **Create your workspace** layout (`.glass-strong` primary card, live topbar name preview, work-domain suggestion chip, 3-item metadata footer).
- Adds a compact identity strip directly above the form showing `Signed in as {email}` with a quiet **Expecting an invite?** jump button that focuses/scrolls to the invite recovery panel.
- Suppresses `autoFocus` on the workspace name input when `!emailClaim` so users see the missing-email warning first.
- Keeps the recessed `.glass-thin` **Expecting an invite?** panel below with **Check for invites**, **Copy email**, and **Use another account**.

### 3. Invite-First Mode (`?invited=1` present)

- Page heading becomes **No invite found for this account** with a concise explanation that invites match the exact signed-in email.
- The featured `.glass-strong` card leads with the signed-in email (`{email}`) and three clear actions:
  1. **Use another account** (`Button variant="primary"`, submits `signOutAction`)
  2. **Check for invites** (`Button variant="secondary"`, refreshes and reports status)
  3. **Copy email** (`Button variant="ghost"`, copies `{email}` to clipboard with confirmation)
- Below it, a recessed `.glass-thin` disclosure (**Starting fresh instead? Create a new workspace**) is collapsed by default. Expanding it reveals the exact same workspace creation form, preventing accidental duplicate workspaces while keeping the escape hatch one click away.
- Missing `emailClaim` warning (`!emailClaim`) remains prominently displayed above the primary card in both modes.

## Testing & Verification

- Unit tests in `src/features/settings/inviteMessage.test.ts` verifying `next=%2Foverview%3Finvited%3D1` is appended cleanly to plain URLs and URLs that already have query parameters.
- Unit tests in `src/features/dashboard/workspaceNameSuggestion.test.ts` (or a dedicated helper test) covering `isInviteArrival`.
- Run `npm run test`, `npm run typecheck`, and targeted `npx eslint` on all touched files.
