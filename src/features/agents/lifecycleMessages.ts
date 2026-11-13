import type { AgentStatus } from "./types";

/** Confirmation text after a status change. `status` is the status the agent moved TO. */
export function lifecycleMessage(name: string, status: AgentStatus, live: boolean): string {
  if (!live) {
    return status === "PAUSED"
      ? `${name} paused (local demo).`
      : status === "REVOKED"
        ? `${name} revoked (local demo).`
        : `${name} resumed (local demo).`;
  }
  return status === "PAUSED"
    ? `${name} paused. Preflight will fail closed.`
    : status === "REVOKED"
      ? `${name} revoked. This cannot be undone.`
      : `${name} resumed.`;
}
