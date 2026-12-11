import { permissionsFor, type WorkspacePermission } from "./permissions";
import { ROLE_THEME } from "./role-theme";
import type { SessionRole } from "./types";

/** What each permission lets a person do, in plain words. Keyed by permission so a new one fails typecheck until described. */
export const PERMISSION_COPY: Record<WorkspacePermission, string> = {
  "agents:read": "See agents and their status",
  "agents:write": "Register and rename agents",
  "agents:lifecycle": "Pause, resume or revoke agents",
  "policies:read": "Read spending rules",
  "policies:write": "Publish new spending rule versions",
  "preflight:run": "Test payments against spending rules",
  "approvals:read": "See payments waiting for review",
  "approvals:decide": "Approve or reject held payments",
  "payments:read": "See payments and receipts",
  "payments:execute": "Settle allowed payments",
  "providers:read": "See providers and their services",
  "providers:write": "Register providers and services",
  "members:read": "See who is in the workspace",
  "members:write": "Add people and change their roles",
  "approvers:manage": "Choose who approves held payments and how many must agree",
  "incidents:write": "Stop all payments or freeze an agent",
};

export const ROLE_ORDER: readonly SessionRole[] = ["owner", "admin", "developer", "reviewer"];

export function describeRole(role: SessionRole): { role: SessionRole; label: string; abilities: string[] } {
  return {
    role,
    label: ROLE_THEME[role].label,
    abilities: permissionsFor(role).map((permission) => PERMISSION_COPY[permission]),
  };
}
