import { toNumber } from "@/lib/format";
import type { Transaction } from "@/features/transactions/types";

export type ActivitySummary = {
  total: number;
  settled: number;
  /** Requests that stopped without moving funds (refused, rejected, expired). */
  stopped: number;
  /** Requests whose settlement could not be confirmed. Not "stopped": funds may or may not have moved. */
  unknown: number;
  /** Requests a reviewer still has to decide. */
  waiting: number;
  /** Sum of settled amounts on `day` (YYYY-MM-DD). Display only: the backend owns real totals. */
  settledOnDay: number;
};

/** The ledger rows that belong to one agent, newest first. Prefer agentId when present. */
export function requestsForAgent(
  transactions: readonly Transaction[],
  agent: string | { id?: string; name: string },
): Transaction[] {
  const name = typeof agent === "string" ? agent : agent.name;
  const id = typeof agent === "string" ? undefined : agent.id;
  return transactions
    .filter((tx) => (id && tx.agentId ? tx.agentId === id : tx.agentName === name))
    .sort((a, b) => b.requestedAt.localeCompare(a.requestedAt));
}

export function summarizeActivity(
  requests: readonly Transaction[],
  day: string,
): ActivitySummary {
  const summary: ActivitySummary = { total: requests.length, settled: 0, stopped: 0, unknown: 0, waiting: 0, settledOnDay: 0 };
  for (const tx of requests) {
    if (tx.outcome === "SETTLED") {
      summary.settled += 1;
      if (tx.requestedAt.startsWith(day)) summary.settledOnDay += toNumber(tx.amount);
    } else if (tx.outcome === "AWAITING_APPROVAL" || tx.outcome === "APPROVED_SETTLING") {
      summary.waiting += 1;
    } else if (tx.outcome === "UNKNOWN_SETTLEMENT") {
      summary.unknown += 1;
    } else {
      summary.stopped += 1;
    }
  }
  return summary;
}
