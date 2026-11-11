import type { SessionRole } from "./types";

/**
 * Matrix A permission strings — mirror of backend `workspace-permissions.ts`.
 * Used for UX gating only; the API still enforces RBAC.
 */
export const WorkspacePermissions = {
  AGENTS_READ: "agents:read",
  AGENTS_WRITE: "agents:write",
  AGENTS_LIFECYCLE: "agents:lifecycle",
  POLICIES_READ: "policies:read",
  POLICIES_WRITE: "policies:write",
  PREFLIGHT_RUN: "preflight:run",
  APPROVALS_READ: "approvals:read",
  APPROVALS_DECIDE: "approvals:decide",
} as const;

export type WorkspacePermission =
  (typeof WorkspacePermissions)[keyof typeof WorkspacePermissions];

const ROLE_PERMISSIONS: Record<SessionRole, readonly WorkspacePermission[]> = {
  owner: [
    WorkspacePermissions.AGENTS_READ,
    WorkspacePermissions.AGENTS_WRITE,
    WorkspacePermissions.AGENTS_LIFECYCLE,
    WorkspacePermissions.POLICIES_READ,
    WorkspacePermissions.POLICIES_WRITE,
    WorkspacePermissions.PREFLIGHT_RUN,
    WorkspacePermissions.APPROVALS_READ,
    WorkspacePermissions.APPROVALS_DECIDE,
  ],
  admin: [
    WorkspacePermissions.AGENTS_READ,
    WorkspacePermissions.POLICIES_READ,
    WorkspacePermissions.POLICIES_WRITE,
    WorkspacePermissions.PREFLIGHT_RUN,
    WorkspacePermissions.APPROVALS_READ,
    WorkspacePermissions.APPROVALS_DECIDE,
  ],
  developer: [
    WorkspacePermissions.AGENTS_READ,
    WorkspacePermissions.POLICIES_READ,
    WorkspacePermissions.PREFLIGHT_RUN,
  ],
  reviewer: [
    WorkspacePermissions.AGENTS_READ,
    WorkspacePermissions.POLICIES_READ,
    WorkspacePermissions.APPROVALS_READ,
  ],
};

export function can(role: SessionRole, permission: WorkspacePermission): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}
