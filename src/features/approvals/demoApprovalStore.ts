import { createDemoApprovals } from "./mockApprovals";
import type { ApprovalRequest } from "./types";

/** Where this browser keeps the demo queue and the decisions made on it. */
export function demoApprovalsKey(workspaceId: string): string {
  return `aegora:approvals:demo-v2:${workspaceId}`;
}

/** The saved text, or null when nothing is saved or the browser blocks storage. */
export function readSavedDemoApprovals(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function parseRows(raw: string | null): ApprovalRequest[] | null {
  if (!raw) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value) || value.length === 0) return null;
    if (!value.every((row) => row &&
      typeof row.id === "string" &&
      typeof row.agentName === "string" &&
      typeof row.providerName === "string" &&
      typeof row.amount === "string" &&
      typeof row.expiresAt === "string" &&
      Array.isArray(row.riskFlags) &&
      Array.isArray(row.reasonCodes) &&
      ["PENDING", "APPROVED", "REJECTED", "EXPIRED"].includes(row.status))) {
      return null;
    }
    return value as ApprovalRequest[];
  } catch {
    return null;
  }
}

/** The demo queue as it stands: the saved rows, or fresh samples when nothing usable is saved. */
export function currentDemoApprovals(raw: string | null): ApprovalRequest[] {
  return parseRows(raw) ?? createDemoApprovals();
}
