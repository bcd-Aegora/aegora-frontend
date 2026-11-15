import type { ApiClient } from "@/lib/api/client";
import { mapApiApproval } from "./mapApiApproval";
import type { ApprovalRequest } from "./types";

/**
 * Loads the approval queue with agent, service and provider names. The queue itself must load or
 * this throws (a failed load is never an empty queue); the name lookups are best effort, and a
 * failed one falls back to the ids rather than hiding the queue.
 */
export async function loadApprovals(api: ApiClient): Promise<ApprovalRequest[]> {
  const [rows, agents, services, providers] = await Promise.all([
    api.listApprovals(),
    api.listAgents().catch(() => []),
    api.listServices().catch(() => []),
    api.listProviders().catch(() => []),
  ]);
  return rows.map((row) => mapApiApproval(row, { agents, services, providers }));
}
