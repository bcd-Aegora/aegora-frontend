# Workspace Setup Wizard — Name, Invite, Open the Console

Date: 2026-12-10  
Scope: `aegora-frontend` (`NoWorkspaceEmpty`, new `features/onboarding`, new `/welcome` route)  
Builds on: [2026-12-09 Create Your Workspace — Invite-Aware Arrival](./2026-12-09-create-workspace-invite-guardrail-design.md)

## Problem

Creating a workspace dropped a new owner straight onto Overview, on their own. Teammates could only be added later, from **Settings → Members**, and the creation screen gave little sense of what was being made.

## Flow

1. **Step 1 — Create your workspace** (`NoWorkspaceEmpty`, shown by the dashboard layout when the user has no memberships). Name the workspace. `createWorkspaceAction` now redirects to `/welcome` instead of `/overview`.
2. **Step 2 — Invite your team** (`/welcome`, `SetupTeamStep`). Optional. Add people by work email with a role (Finance admin, Developer, Reviewer). **Skip for now** or **Continue to console** both go to `/overview`.
3. **Console.** On first visit, Overview opens the existing `ConsoleTour` guide, followed by the `FirstRunChecklist` (agent → spending rule → test request).

Invite-first mode (`?invited=1`) is unchanged in behavior: it keeps its own copy and actions, has no step marker and no preview, and its "Create a new workspace" escape hatch uses the same form.

## Layout

- `SetupFrame` (`features/onboarding/SetupFrame.tsx`) is shared by both steps. It has the same banner, locked rail and topbar as `ConsoleShell`. The banner shows the real-session environment line (`Base Sepolia · Test network — policy decisions are live, no real funds move.`), so setup reads as the first screen of the console. A quiet `1 of 2` / `2 of 2` marker sits in the topbar, not above the heading.
- From `lg`: content on the left (max 32rem), **live workspace preview** on the right (sticky). Below `lg`: content, then the preview, then the closing actions (`footer` slot). This keeps the list of invited people above the exit button on mobile.
- `WorkspacePreview` renders the workspace as it is being built: a lettered mark and the name, the head count and network, the owner row, and one row per invite with an `Invited` status badge. Empty states say what will appear there.
- Decisions: no numbered circles, small-caps labels or stacked cards. Secondary help is plain text with text-link actions. There is one primary action per state: **Create workspace** on step 1, **Add to workspace** on step 2 until someone is added, then **Continue to console**.

## Safety

- `/welcome` is protected by the proxy (`DASHBOARD_HREFS` + matcher; `nav.test.ts` checks both stay aligned). The page sends signed-out users to login, users without a workspace to `/overview` (which shows step 1), and demo or non-owner sessions to `/overview`.
- Hiding the step is UX only. Invites call the same `POST /v1/workspaces/:id/members` as Settings → Members, and the backend enforces owner-only member writes.
- The setup step never offers the Owner role (`SETUP_INVITE_ROLES`). Settings → Members still does.
- Each invite reports the API's `inviteEmail` outcome with `inviteEmailNotice`, and always offers **Copy invite message** (`inviteMessage`, which carries the `invited=1` hint).
- No backend, schema or API contract changes.

## Testing & Verification

- `src/features/onboarding/teamInvites.test.ts`: blank, malformed, own-email and duplicate invites are rejected; valid emails are trimmed and lower-cased; Owner is never offered; role labels match the console.
- `src/features/dashboard/nav.test.ts`: `/welcome` is protected, kept out of the nav, and has a proxy matcher entry.
- `npm run test`, `npm run typecheck`, `npm run lint`, `npm run build`. Both steps were checked visually at 1440×900 and 390×844 using temporary preview routes, deleted afterwards.
