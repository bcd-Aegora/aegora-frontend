import { toNumber } from "@/lib/format";
import { limitMessage } from "./agentLook";
import { needsRules, type RulesById } from "./agentRules";
import { waitingLabel, type PendingState } from "./pendingApprovals";
import { spentFor, type SpendState } from "./spendToday";
import type { Agent } from "./types";

/** Why an agent appears in the attention spotlight. Most serious first. */
export type AttentionReason = "frozen" | "needs-rules" | "waiting" | "near-limit" | "paused";

export type AttentionItem = {
  agent: Agent;
  reason: AttentionReason;
  /** Short reason shown beside the name. */
  detail: string;
};

const RANK: Record<AttentionReason, number> = {
  frozen: 0,
  "needs-rules": 1,
  waiting: 2,
  "near-limit": 3,
  paused: 4,
};

/** How many agents the spotlight shows before offering “show the rest”. */
export const ATTENTION_SPOTLIGHT = 4;

function waitingCount(waiting: PendingState | undefined, agentId: string): number {
  return waiting?.kind === "ready" ? (waiting.byAgent.get(agentId) ?? 0) : 0;
}

/** The single most serious reason for one agent, or null when quiet / revoked. */
export function attentionReasonFor(
  agent: Agent,
  {
    frozen,
    rules,
    waiting,
    spend,
  }: {
    frozen: ReadonlySet<string>;
    rules: RulesById;
    waiting?: PendingState;
    spend?: SpendState;
  },
): AttentionReason | null {
  if (agent.status === "REVOKED") return null;
  if (frozen.has(agent.id)) return "frozen";
  if (needsRules(agent, rules)) return "needs-rules";
  if (waitingCount(waiting, agent.id) > 0) return "waiting";
  const state = rules[agent.id];
  if (state?.kind === "set") {
    const spent = spentFor(spend, agent, state.rules.asset);
    if (spent !== null && limitMessage(spent, toNumber(state.rules.dailyBudget))) return "near-limit";
  }
  if (agent.status === "PAUSED") return "paused";
  return null;
}

export function attentionDetail(
  agent: Agent,
  reason: AttentionReason,
  {
    rules,
    waiting,
    spend,
  }: {
    rules: RulesById;
    waiting?: PendingState;
    spend?: SpendState;
  },
): string {
  if (reason === "frozen") return "New requests are blocked.";
  if (reason === "needs-rules") return "No spending rules yet.";
  if (reason === "waiting") return waitingLabel(waitingCount(waiting, agent.id));
  if (reason === "paused") return "New requests are refused.";
  const state = rules[agent.id];
  if (state?.kind === "set") {
    const spent = spentFor(spend, agent, state.rules.asset);
    if (spent !== null) {
      const near = limitMessage(spent, toNumber(state.rules.dailyBudget));
      if (near) return near;
    }
  }
  return "Near today's settled budget.";
}

/** Ranked agents that need a person. Revoked agents never appear. */
export function attentionFor(
  agents: readonly Agent[],
  opts: {
    frozen: ReadonlySet<string>;
    rules: RulesById;
    waiting?: PendingState;
    spend?: SpendState;
  },
): AttentionItem[] {
  const items: AttentionItem[] = [];
  for (const agent of agents) {
    const reason = attentionReasonFor(agent, opts);
    if (!reason) continue;
    items.push({ agent, reason, detail: attentionDetail(agent, reason, opts) });
  }
  return items.sort(
    (a, b) =>
      RANK[a.reason] - RANK[b.reason] ||
      new Date(b.agent.updatedAt).getTime() - new Date(a.agent.updatedAt).getTime(),
  );
}
