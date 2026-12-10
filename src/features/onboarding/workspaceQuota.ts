import type { ApiWorkspaceRole } from "@/lib/api/types";

/** How many workspaces the caller owns, and the most they may own (backend `GET /v1/workspaces/quota`). */
export type WorkspaceQuota = { owned: number; limit: number };

/** Backend error code when creating would pass the per-owner limit. */
export const WORKSPACE_LIMIT_REACHED = "WORKSPACE_LIMIT_REACHED";

export function isAtWorkspaceLimit(quota: WorkspaceQuota): boolean {
  return quota.owned >= quota.limit;
}

export function workspaceQuotaLine(quota: WorkspaceQuota): string {
  return `You own ${quota.owned} of ${quota.limit} workspaces.`;
}

/** Same wording as the backend refusal, for when the page already knows the limit is reached. */
export function workspaceLimitMessage(quota: WorkspaceQuota): string {
  const noun = quota.owned === 1 ? "workspace" : "workspaces";
  return `You own ${quota.owned} ${noun}, the most allowed. Contact support to raise the limit.`;
}

const ROLE_LABELS: Record<ApiWorkspaceRole, string> = {
  OWNER: "Owner",
  ADMIN: "Admin",
  DEVELOPER: "Developer",
  REVIEWER: "Reviewer",
};

export function workspaceRoleLabel(role: ApiWorkspaceRole): string {
  return ROLE_LABELS[role];
}
