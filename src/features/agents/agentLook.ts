import type { EmblemVariant } from "./AgentEmblem";
import type { RulesState } from "./agentRules";
import type { AgentStatus } from "./types";

export type Look = "revoked" | "frozen" | "paused" | "needs-rules" | "ready";

/** When several states apply, the most serious one decides how the agent is drawn. */
export function lookFor({
  status,
  frozen,
  rules,
}: {
  status: AgentStatus;
  frozen: boolean;
  rules: RulesState | undefined;
}): Look {
  if (status === "REVOKED") return "revoked";
  if (frozen) return "frozen";
  if (status === "PAUSED") return "paused";
  return rules?.kind === "none" ? "needs-rules" : "ready";
}

export function emblemVariant(look: Look): EmblemVariant {
  if (look === "needs-rules") return "outline";
  if (look === "frozen") return "faded";
  return look === "ready" ? "full" : "greyed";
}

export const LOOK_MESSAGE: Record<"revoked" | "frozen" | "paused", string> = {
  revoked: "Retired. It can never ask to pay again.",
  frozen: "New requests are blocked.",
  paused: "New requests are refused.",
};

/** Agents that share a name get the end of their ID, so two of them can be told apart. */
export function shortIds(agents: readonly { id: string; name: string }[]): ReadonlyMap<string, string> {
  const key = (name: string) => name.trim().toLowerCase();
  const uses = new Map<string, number>();
  for (const agent of agents) uses.set(key(agent.name), (uses.get(key(agent.name)) ?? 0) + 1);
  return new Map(
    agents
      .filter((agent) => (uses.get(key(agent.name)) ?? 0) > 1)
      .map((agent) => [agent.id, `ID …${agent.id.slice(-6)}`]),
  );
}

/** Words for a nearly used budget. About settled payments only, never about what remains. */
export function limitMessage(spent: number, limit: number): string | null {
  if (limit <= 0) return null;
  // The tiny nudge keeps 0.08 of 0.1 from reading as 79%.
  const percent = Math.floor((spent / limit) * 100 + 1e-9);
  if (percent >= 100) return "Today's budget is fully settled";
  return percent >= 80 ? `${percent}% of today's budget settled` : null;
}
