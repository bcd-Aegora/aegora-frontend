import type { Decision } from "@/lib/domain/decision";
import type { Transaction } from "./types";

/**
 * Narrows the payments list by decision and a free-text query. Display filtering only:
 * it never changes a decision or an outcome, which the backend owns.
 */
export function filterTransactions(
  transactions: readonly Transaction[],
  decision: Decision | "ALL",
  query: string,
): Transaction[] {
  const needle = query.trim().toLowerCase();
  return transactions.filter((tx) => {
    if (decision !== "ALL" && tx.decision !== decision) return false;
    if (!needle) return true;
    return [tx.id, tx.correlationId, tx.agentName, tx.providerName, tx.serviceName, tx.network, tx.asset, tx.approvalId ?? ""]
      .some((value) => value.toLowerCase().includes(needle));
  });
}
