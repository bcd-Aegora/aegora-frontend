import type { ApiPolicy } from "@/lib/api/types";

export type PolicyChangeRow = {
  id: string;
  agentId: string;
  agentName: string;
  version: number;
  status: "ACTIVE" | "SUPERSEDED";
  publishedBy: string;
  publishedAt: string;
  policyHash: string;
};

export type PolicyFetchResult =
  | { agentId: string; policies: readonly ApiPolicy[] }
  | { agentId: string; failed: true };

export type PolicyChanges = { rows: PolicyChangeRow[]; failedAgentNames: string[] };

/**
 * Summarises policy versions across agents for the Audit page. The API lists policies per agent,
 * so this is a client-side aggregate. A summary only: the backend decides which policy applies.
 */
export function mapPolicyChanges(input: {
  agents: readonly { id: string; name: string }[];
  results: readonly PolicyFetchResult[];
}): PolicyChanges {
  const names = new Map(input.agents.map((a) => [a.id, a.name]));
  const rows: PolicyChangeRow[] = [];
  const failedAgentNames: string[] = [];

  for (const result of input.results) {
    const agentName = names.get(result.agentId) ?? result.agentId;
    if ("failed" in result) {
      failedAgentNames.push(agentName);
      continue;
    }
    for (const p of result.policies) {
      rows.push({
        id: p.id,
        agentId: p.agentId,
        agentName,
        version: p.version,
        status: p.status,
        publishedBy: p.createdBySubject,
        publishedAt: p.createdAt,
        policyHash: p.policyHash,
      });
    }
  }

  rows.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  return { rows, failedAgentNames };
}
