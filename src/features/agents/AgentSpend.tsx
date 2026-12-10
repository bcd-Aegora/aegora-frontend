import { Meter } from "@/components/ui";
import { Facts } from "@/components/ui/Facts";
import type { PolicyRules } from "@/features/policies/types";
import type { Transaction } from "@/features/transactions/types";
import { toNumber } from "@/lib/format";
import { budgetFigures, settledToday, SPEND_METER_LABEL, usedPercent } from "./spendToday";

/**
 * "What is this agent's budget, and how much of it has it used today?"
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
    <div className="space-y-3">
      <Facts columns={2} items={budgetFigures(rules, spent)} />
      <Meter
        label={SPEND_METER_LABEL}
        used={spent}
        limit={limit}
        valueText={`${usedPercent(spent, limit)}%`}
      />
    </div>
  );
}
