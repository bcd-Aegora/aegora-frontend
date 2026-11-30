import { needsRules, type RulesById } from "./agentRules";
import type { PendingState } from "./pendingApprovals";
import type { Agent } from "./types";

export type Summary = {
  headline: string;
  detail: string;
  missing: number;
  /** True when the attention spotlight / “Show who” is useful. */
  attentionHint: boolean;
};

/** The page's one-line answer. Null when nothing needs attention, so it takes no space. */
export function summaryFor({
  agents,
  rules,
  frozen,
  freezeUnknown,
  stopped,
  waiting,
}: {
  agents: readonly Pick<Agent, "id" | "status">[];
  rules: RulesById;
  frozen: ReadonlySet<string>;
  /** The freeze list failed to load. */
  freezeUnknown: boolean;
  /** A workspace-wide stop is active. */
  stopped: boolean;
  waiting?: PendingState;
}): Summary | null {
  const live = agents.filter((agent) => agent.status !== "REVOKED");
  const missing = agents.filter((agent) => needsRules(agent, rules)).length;
  const frozenCount = live.filter((agent) => frozen.has(agent.id)).length;
  const waitingCount =
    waiting?.kind === "ready"
      ? live.reduce((sum, agent) => sum + (waiting.byAgent.get(agent.id) ?? 0), 0)
      : 0;
  const waitingAgents =
    waiting?.kind === "ready" ? live.filter((agent) => (waiting.byAgent.get(agent.id) ?? 0) > 0).length : 0;
  const failed = live.some((agent) => rules[agent.id]?.kind === "failed");
  const payable = agents.filter((agent) => agent.status === "ACTIVE" && !frozen.has(agent.id)).length;
  const nonePayable = live.length > 0 && payable === 0;
  if (!missing && !frozenCount && !failed && !freezeUnknown && !stopped && !nonePayable && !waitingAgents) {
    return null;
  }

  const headline = stopped
    ? "All payments are stopped."
    : freezeUnknown
      ? "It isn't known which agents can ask to pay."
      : payable === 0
        ? "No agent can ask to pay."
        : `${payable} of ${agents.length} ${agents.length === 1 ? "agent" : "agents"} can ask to pay.`;
  const detail = [
    frozenCount ? `${frozenCount} frozen.` : "",
    missing ? `${missing} ${missing === 1 ? "needs" : "need"} spending rules.` : "",
    waitingAgents ? `${waitingCount} ${waitingCount === 1 ? "payment" : "payments"} waiting.` : "",
    failed ? "Some spending rules couldn't load." : "",
  ]
    .filter(Boolean)
    .join(" ");
  return {
    headline,
    detail,
    missing,
    attentionHint: missing > 0 || frozenCount > 0 || waitingAgents > 0 || nonePayable || stopped,
  };
}
