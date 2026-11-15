import type { Agent } from "@/features/agents/types";
import { asSentence } from "@/features/incidents/incidentRules";
import type { AgentPolicy } from "@/features/policies/types";
import type { Transaction } from "@/features/transactions/types";
import { toNumber } from "@/lib/format";

export type AttentionItem = {
  id: string;
  text: string;
  href: string;
  cta: string;
  /** Short subject (agent or provider name) so a link can be named apart from its siblings. */
  subject: string;
};

export type AttentionInput = {
  now: Date;
  /** UTC day, YYYY-MM-DD, for "today" spend. */
  day: string;
  agents: readonly Pick<Agent, "id" | "name" | "status">[];
  pendingCount: number;
  agentIncidents: readonly { id: string; agentId: string; summary: string }[];
  degradedProviders: readonly string[];
  transactions: readonly Transaction[];
  /** Only policies that loaded. */
  policies: readonly AgentPolicy[];
};

export const BUDGET_WARN_RATIO = 0.8;
export const EXPIRY_WARN_DAYS = 7;
const DAY_MS = 86_400_000;
/** Absorbs float error from summing decimal amounts (0.1 + 0.7 is 0.7999...). */
const EPS = 1e-9;

/**
 * What needs a person. Display-only thresholds: the backend decides every payment, so the copy
 * states facts (spent, expires) and never what the backend will do.
 */
export function buildAttention(input: AttentionInput): AttentionItem[] {
  const { now, day, agents, pendingCount, agentIncidents, degradedProviders, transactions, policies } = input;
  const items: AttentionItem[] = [];

  for (const incident of agentIncidents) {
    const name = agents.find((a) => a.id === incident.agentId)?.name ?? "An agent";
    items.push({
      id: incident.id,
      text: `${name} is frozen: ${asSentence(incident.summary)} Its new payment requests are blocked.`,
      href: `/agents/${incident.agentId}`,
      cta: "Open agent",
      subject: name,
    });
  }

  if (pendingCount > 0) {
    items.push({
      id: "approvals",
      text: `${pendingCount} payment${pendingCount === 1 ? " is" : "s are"} waiting for a decision. Nothing settles until someone reviews.`,
      href: "/approvals",
      cta: "Review now",
      subject: "approvals",
    });
  }

  for (const agent of agents) {
    if (agent.status === "PAUSED") {
      items.push({
        id: `paused-${agent.id}`,
        text: `${agent.name} is paused. Its new payment requests are refused until it is resumed.`,
        href: "/agents",
        cta: "Open agents",
        subject: agent.name,
      });
    }
  }

  for (const name of degradedProviders) {
    items.push({
      id: `provider-${name}`,
      text: `${name} needs attention. Payments may be paused or fail.`,
      href: `/services?q=${encodeURIComponent(name)}`,
      cta: "Review in catalog",
      subject: name,
    });
  }

  const revoked = new Set(agents.filter((a) => a.status === "REVOKED").map((a) => a.id));
  for (const policy of policies) {
    if (revoked.has(policy.agentId)) continue;
    const active = policy.versions.find((v) => v.status === "ACTIVE");
    if (!active) continue;
    const rules = active.rules;

    const expires = rules.expiresAt ? Date.parse(rules.expiresAt) : Number.NaN;
    if (!Number.isNaN(expires) && expires - now.getTime() <= EXPIRY_WARN_DAYS * DAY_MS) {
      const when = new Date(expires).toISOString().slice(0, 10);
      items.push({
        id: `expiry-${policy.agentId}`,
        text:
          expires <= now.getTime()
            ? `${policy.agentName}'s spending rules (v${active.version}) expired on ${when}. Review them.`
            : `${policy.agentName}'s spending rules (v${active.version}) expire on ${when}. Review them before then.`,
        href: "/policies",
        cta: "Open spending rules",
        subject: policy.agentName,
      });
    }

    const budget = toNumber(rules.dailyBudget);
    if (budget > 0) {
      const agent = agents.find((a) => a.id === policy.agentId);
      const spent = transactions
        .filter(
          (tx) =>
            tx.outcome === "SETTLED" &&
            tx.requestedAt.startsWith(day) &&
            tx.asset === rules.asset &&
            tx.network === rules.network &&
            (tx.agentId ? tx.agentId === policy.agentId : tx.agentName === (agent?.name ?? policy.agentName)),
        )
        .reduce((sum, tx) => sum + toNumber(tx.amount), 0);
      if (spent / budget >= BUDGET_WARN_RATIO - EPS) {
        items.push({
          id: `budget-${policy.agentId}`,
          text: `${policy.agentName} has settled ${Math.floor((spent / budget) * 100 + EPS)}% of its ${rules.dailyBudget} ${rules.asset} daily budget today (UTC).`,
          href: `/agents/${policy.agentId}`,
          cta: "Open agent",
          subject: policy.agentName,
        });
      }
    }
  }

  return items;
}
