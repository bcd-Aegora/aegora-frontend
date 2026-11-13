import { Meter } from "@/components/ui";
import { INITIAL_POLICIES } from "@/features/policies/mockPolicies";
import type { PolicyRules } from "@/features/policies/types";
import { DEMO_DAY, INITIAL_TRANSACTIONS } from "@/features/transactions/mockTransactions";
import type { Transaction } from "@/features/transactions/types";
import { toNumber } from "@/lib/format";

type Ledger = {
  rules: PolicyRules | null;
  transactions: readonly Transaction[];
  day: string;
  agentId?: string;
};

/**
 * "How much of today's budget has this agent used?" on its agent card.
 * Display only: the backend enforces the real limit. Pass `ledger` for live data;
 * omit it for demo mocks; pass `null` when the list page has no ledger slice yet.
 */
export function AgentSpend({
  agentId,
  agentName,
  ledger,
}: {
  agentId: string;
  agentName: string;
  ledger?: Ledger | null;
}) {
  if (ledger === null) {
    return (
      <p className="text-xs text-brand-muted">
        Open details to see today&apos;s settled spend against the published daily budget.
      </p>
    );
  }

  const rules =
    ledger?.rules ??
    INITIAL_POLICIES.find((p) => p.agentId === agentId)?.versions[0]?.rules ??
    null;
  if (!rules) {
    return (
      <p className="text-xs text-brand-muted">
        No policy published yet, so there is no budget to show.
      </p>
    );
  }

  const transactions = ledger?.transactions ?? INITIAL_TRANSACTIONS;
  const day = ledger?.day ?? DEMO_DAY;
  const matchId = ledger?.agentId ?? agentId;
  const spent = transactions
    .filter(
      (tx) =>
        tx.outcome === "SETTLED" &&
        tx.requestedAt.startsWith(day) &&
        (tx.agentId ? tx.agentId === matchId : tx.agentName === agentName) &&
        tx.asset === rules.asset,
    )
    .reduce((sum, tx) => sum + toNumber(tx.amount), 0);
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
