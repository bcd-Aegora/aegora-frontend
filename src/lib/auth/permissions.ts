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
  PAYMENTS_READ: "payments:read",
  PAYMENTS_EXECUTE: "payments:execute",
  PROVIDERS_READ: "providers:read",
  PROVIDERS_WRITE: "providers:write",
  MEMBERS_READ: "members:read",
  MEMBERS_WRITE: "members:write",
  /**
   * Open or clear risk incidents (stop all payments, freeze an agent).
   * Frontend mirror only: the backend has not defined this permission yet (spec §8). UX only.
   */
  INCIDENTS_WRITE: "incidents:write",
  /** System status and chain-sync recovery (backend `chain-sync:manage`). OWNER and ADMIN only. */
  CHAIN_SYNC_MANAGE: "chain-sync:manage",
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
    WorkspacePermissions.PAYMENTS_READ,
    WorkspacePermissions.PAYMENTS_EXECUTE,
    WorkspacePermissions.PROVIDERS_READ,
    WorkspacePermissions.PROVIDERS_WRITE,
    WorkspacePermissions.MEMBERS_READ,
    WorkspacePermissions.MEMBERS_WRITE,
    WorkspacePermissions.INCIDENTS_WRITE,
    WorkspacePermissions.CHAIN_SYNC_MANAGE,
  ],
  admin: [
    WorkspacePermissions.AGENTS_READ,
    WorkspacePermissions.POLICIES_READ,
    WorkspacePermissions.POLICIES_WRITE,
    WorkspacePermissions.PREFLIGHT_RUN,
    WorkspacePermissions.APPROVALS_READ,
    WorkspacePermissions.APPROVALS_DECIDE,
    WorkspacePermissions.PAYMENTS_READ,
    WorkspacePermissions.PAYMENTS_EXECUTE,
    WorkspacePermissions.PROVIDERS_READ,
    WorkspacePermissions.PROVIDERS_WRITE,
    WorkspacePermissions.MEMBERS_READ,
    WorkspacePermissions.INCIDENTS_WRITE,
    WorkspacePermissions.CHAIN_SYNC_MANAGE,
  ],
  developer: [
    WorkspacePermissions.AGENTS_READ,
    WorkspacePermissions.POLICIES_READ,
    WorkspacePermissions.PREFLIGHT_RUN,
    WorkspacePermissions.PAYMENTS_READ,
    WorkspacePermissions.PAYMENTS_EXECUTE,
    WorkspacePermissions.PROVIDERS_READ,
    WorkspacePermissions.PROVIDERS_WRITE,
    WorkspacePermissions.MEMBERS_READ,
  ],
  reviewer: [
    WorkspacePermissions.AGENTS_READ,
    WorkspacePermissions.POLICIES_READ,
    WorkspacePermissions.APPROVALS_READ,
    WorkspacePermissions.PAYMENTS_READ,
    WorkspacePermissions.PROVIDERS_READ,
    WorkspacePermissions.MEMBERS_READ,
  ],
};

export function can(role: SessionRole, permission: WorkspacePermission): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}

export function permissionsFor(role: SessionRole): readonly WorkspacePermission[] {
  return ROLE_PERMISSIONS[role];
}
