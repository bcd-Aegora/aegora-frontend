import { Meter } from "@/components/ui";
import type { PolicyRules } from "@/features/policies/types";
import type { Transaction } from "@/features/transactions/types";
import { toNumber } from "@/lib/format";
import { settledToday } from "./spendToday";

/**
 * "How much of today's budget has this agent used?"
 * Display only: the backend enforces the real limit.
 */
export function AgentSpend({
  agentId,
  agentName,
  rules,
  transactions,
  day,
}: {
  agentId: string;
  agentName: string;
  rules: PolicyRules;
  transactions: readonly Transaction[];
  day: string;
}) {
  const spent = settledToday(transactions, { agentId, agentName, asset: rules.asset, day });
  const limit = toNumber(rules.dailyBudget);
  return (
    <Meter
      label="Settled today vs daily budget"
      used={spent}
      limit={limit}
      valueText={`${spent.toFixed(2)} of ${limit.toFixed(2)} ${rules.asset}`}
    />
  );
}
