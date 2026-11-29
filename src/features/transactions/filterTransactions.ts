import type { Decision } from "@/lib/domain/decision";
import type { Transaction, TxOutcome } from "./types";

/** Plain-language groups of outcomes, matching the payment totals summary. */
export type OutcomeGroup = "ALL" | "MOVED" | "HELD" | "AWAITING" | "UNKNOWN" | "STOPPED";

export const OUTCOME_GROUPS: Record<Exclude<OutcomeGroup, "ALL">, readonly TxOutcome[]> = {
  MOVED: ["SETTLED"],
  HELD: ["AWAITING_APPROVAL", "APPROVED_SETTLING"],
  AWAITING: ["AWAITING_APPROVAL"],
  UNKNOWN: ["UNKNOWN_SETTLEMENT"],
  STOPPED: ["REFUSED", "REJECTED", "EXPIRED"],
};

export const OUTCOME_GROUP_OPTIONS: readonly { value: OutcomeGroup; label: string }[] = [
  { value: "ALL", label: "Any outcome" },
  { value: "MOVED", label: "Funds moved" },
  { value: "HELD", label: "On hold" },
  { value: "AWAITING", label: "Awaiting review" },
  { value: "UNKNOWN", label: "Settlement unknown" },
  { value: "STOPPED", label: "Stopped" },
];

/**
 * Narrows the payments list by decision and a free-text query. Display filtering only:
 * it never changes a decision or an outcome, which the backend owns.
 */
export function filterTransactions(
  transactions: readonly Transaction[],
  decision: Decision | "UNKNOWN" | "ALL",
  query: string,
  outcome: OutcomeGroup = "ALL",
): Transaction[] {
  const needle = query.trim().toLowerCase();
  return transactions.filter((tx) => {
    if (decision !== "ALL" && (tx.decision ?? "UNKNOWN") !== decision) return false;
    if (outcome !== "ALL" && !OUTCOME_GROUPS[outcome].includes(tx.outcome)) return false;
    if (!needle) return true;
    return [tx.id, tx.correlationId, tx.agentName, tx.providerName, tx.serviceName, tx.network, tx.asset, tx.approvalId ?? ""]
      .some((value) => value.toLowerCase().includes(needle));
  });
}
