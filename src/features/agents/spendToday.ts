import type { Transaction } from "@/features/transactions/types";
import { toNumber } from "@/lib/format";

/** Today's payments, loaded once for the whole list. */
export type SpendState =
  | { kind: "loading" }
  | { kind: "ready"; transactions: readonly Transaction[]; day: string }
  | { kind: "failed" };

/** Null when unknown (not loaded, failed, or no permission): never shown as zero. */
export function spentFor(
  spend: SpendState | undefined,
  agent: { id: string; name: string },
  asset: string,
): number | null {
  if (spend?.kind !== "ready") return null;
  return settledToday(spend.transactions, { agentId: agent.id, agentName: agent.name, asset, day: spend.day });
}

/** Share of the budget a settled amount has used, 0..100. Display only. */
export function usedPercent(spent: number, limit: number): number {
  return limit > 0 ? Math.round(Math.min(spent / limit, 1) * 100) : 0;
}

/** The meter label every agent budget panel uses for the money already spent. */
export const SPEND_METER_LABEL = "Approval budget used against the full approval budget";

/** The meter label for money still waiting for a decision. */
export const AWAITING_METER_LABEL = "Awaiting a decision";

/** A meter's own text: what is used, of what, and the share. */
export function meterText(used: number, limit: number, asset: string): string {
  return `${used.toFixed(2)} of ${limit} ${asset} \u00b7 ${usedPercent(used, limit)}%`;
}

/** The two figures every agent surface states: the day's budget and what is used of it. */
export function budgetFigures(
  rules: { dailyBudget: string; asset: string },
  spent: number,
): readonly { label: string; value: string }[] {
  return [
    { label: "Daily budget", value: `${rules.dailyBudget} ${rules.asset}` },
    { label: "Approval Budget Used", value: `${spent.toFixed(2)} ${rules.asset}` },
  ];
}

/**
 * What this agent has settled on one UTC day, in one asset. For display only: the backend also counts
 * money held for requests still in flight, and it alone decides what is left of a budget.
 */
export function settledToday(
  transactions: readonly Transaction[],
  { agentId, agentName, asset, day }: { agentId: string; agentName: string; asset: string; day: string },
): number {
  return transactions
    .filter(
      (tx) =>
        tx.outcome === "SETTLED" &&
        tx.requestedAt.startsWith(day) &&
        (tx.agentId ? tx.agentId === agentId : tx.agentName === agentName) &&
        tx.asset === asset,
    )
    .reduce((sum, tx) => sum + toNumber(tx.amount), 0);
}
