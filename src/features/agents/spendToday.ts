import type { Transaction } from "@/features/transactions/types";
import { toNumber } from "@/lib/format";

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
