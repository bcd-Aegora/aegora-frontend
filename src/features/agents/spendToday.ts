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
