import type { RulesState } from "@/features/agents/agentRules";
import type { Agent } from "@/features/agents/types";
import type { ApiAgent } from "@/lib/api/types";
import { emptyAgentPolicy } from "./mapApiPolicy";
import type { AgentPolicy } from "./types";

export function buildAgentPolicy(
  agent: Pick<Agent, "id" | "name" | "status">,
  rules: RulesState | undefined,
): AgentPolicy | null {
  if (!rules || rules.kind === "loading") return null;

  const base = emptyAgentPolicy({
    id: agent.id,
    name: agent.name,
    status: agent.status,
  } as ApiAgent);

  if (rules.kind !== "set") return base;

  return {
    ...base,
    versions: [
      {
        ...base.versions[0],
        version: rules.version,
        status: "ACTIVE",
        rules: rules.rules,
      },
    ],
  };
}