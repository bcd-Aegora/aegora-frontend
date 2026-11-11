import { Meter } from "@/components/ui";
import { INITIAL_POLICIES } from "@/features/policies/mockPolicies";
import { DEMO_DAY, INITIAL_TRANSACTIONS } from "@/features/transactions/mockTransactions";
import { toNumber } from "@/lib/format";

/**
 * "How much of today's budget has this agent used?" on its agent card.
 * Display only: the backend enforces the real limit. A brand-new agent has no policy yet,
 * so we say that instead of showing an empty bar.
 */
export function AgentSpend({ agentId, agentName }: { agentId: string; agentName: string }) {
  const rules = INITIAL_POLICIES.find((p) => p.agentId === agentId)?.versions[0]?.rules;
  if (!rules) {
    return <p className="text-xs text-brand-muted">No policy published yet, so there is no budget to show.</p>;
  }
  const spent = INITIAL_TRANSACTIONS.filter(
    (tx) => tx.agentName === agentName && tx.outcome === "SETTLED" && tx.requestedAt.startsWith(DEMO_DAY),
  ).reduce((sum, tx) => sum + toNumber(tx.amount), 0);
  const limit = toNumber(rules.dailyBudget);
  return (
    <div className="rounded-2xl bg-white/70 p-4">
      <Meter
        label="Settled today vs daily budget"
        used={spent}
        limit={limit}
        valueText={`${spent.toFixed(2)} of ${limit.toFixed(2)} ${rules.asset}`}
      />
    </div>
  );
}
