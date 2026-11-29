import type { StatusTone } from "@/components/ui/StatusBadge";
import type { ApprovalRequest } from "@/features/approvals/types";
import type { Transaction, TxOutcome } from "./types";

export const OUTCOME_LABEL: Record<TxOutcome, string> = {
  SETTLED: "Settled",
  AWAITING_APPROVAL: "Awaiting approval",
  APPROVED_SETTLING: "Approved · settling",
  UNKNOWN_SETTLEMENT: "Settlement unknown",
  REFUSED: "Refused",
  REJECTED: "Rejected",
  EXPIRED: "Expired",
};

export const OUTCOME_TONE: Record<TxOutcome, StatusTone> = {
  SETTLED: "success",
  AWAITING_APPROVAL: "warning",
  APPROVED_SETTLING: "warning",
  UNKNOWN_SETTLEMENT: "warning",
  REFUSED: "danger",
  REJECTED: "danger",
  EXPIRED: "neutral",
};

/** Plain-language money consequence, so a row never leaves "did funds move?" implicit. */
export const OUTCOME_MONEY: Record<TxOutcome, string> = {
  SETTLED: "Funds moved.",
  AWAITING_APPROVAL: "No funds moved. Waiting for a reviewer.",
  APPROVED_SETTLING: "Approved. The backend now performs the payment.",
  UNKNOWN_SETTLEMENT: "Settlement could not be confirmed. Funds may or may not have moved; check evidence before anyone resends.",
  REFUSED: "No funds moved.",
  REJECTED: "No funds moved. A reviewer rejected it.",
  EXPIRED: "No funds moved. The approval window closed.",
};

/**
 * Reflect approval decisions made this session. Display only: the backend, not this
 * function, decides whether a payment is executed.
 */
export function withApproval(tx: Transaction, approvals: readonly ApprovalRequest[]): Transaction {
  if (!tx.approvalId) return tx;
  const approval = approvals.find((item) => item.id === tx.approvalId);
  if (!approval || tx.outcome !== "AWAITING_APPROVAL") return tx;
  if (approval.status === "APPROVED") {
    return { ...tx, outcome: "APPROVED_SETTLING", approvedBy: approval.decidedBy };
  }
  if (approval.status === "REJECTED") return { ...tx, outcome: "REJECTED" };
  return tx;
}
