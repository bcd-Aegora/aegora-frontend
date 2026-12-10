import { Meter } from "@/components/ui";
import { Facts } from "@/components/ui/Facts";
import type { PolicyRules } from "@/features/policies/types";
import type { Transaction } from "@/features/transactions/types";
import { toNumber } from "@/lib/format";
import {
  AWAITING_METER_LABEL,
  budgetFigures,
  meterText,
  settledToday,
  SPEND_METER_LABEL,
} from "./spendToday";

/**
 * "What is this agent's budget, how much of it is used, and how much is still waiting?"
 * Display only: the backend enforces the real limit.
 */
export function AgentSpend({
  agentId,
  agentName,
  rules,
  transactions,
  day,
  awaiting,
}: {
  agentId: string;
  agentName: string;
  rules: PolicyRules;
  transactions: readonly Transaction[];
  day: string;
  /** Money waiting for a decision, in the policy asset. Null when the approval list is not loaded. */
  awaiting: number | null;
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
        valueText={meterText(spent, limit, rules.asset)}
      />
      {awaiting === null ? null : (
        <Meter
          label={AWAITING_METER_LABEL}
          used={awaiting}
          limit={limit}
          valueText={meterText(awaiting, limit, rules.asset)}
        />
      )}
    </div>
  );
}
