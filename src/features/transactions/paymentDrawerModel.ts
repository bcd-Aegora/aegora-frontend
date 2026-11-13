import type { ApiApproval, ApiReceipt } from "@/lib/api/types";
import { formatAmount, formatUtc, shortHash } from "@/lib/format";
import type { Transaction } from "./types";

export type PaymentEvidence = { receipt: ApiReceipt | null; approval: ApiApproval | null };
export type DrawerFact = { label: string; value: string };

export function approvalSummary(approval: ApiApproval): string {
  if (approval.status === "PENDING") return "Waiting for a reviewer";
  if (approval.status === "EXPIRED") return `Expired ${formatUtc(approval.expiresAt)}`;
  const verb = approval.status === "APPROVED" ? "Approved" : "Rejected";
  const who = approval.decidedBySubject ?? "a reviewer";
  const when = approval.decidedAt ? ` ${formatUtc(approval.decidedAt)}` : "";
  const note = approval.decisionNote ? `. Note: ${approval.decisionNote}` : "";
  return `${verb} by ${who}${when}${note}`;
}

/** The money and evidence facts shown in the payment drawer. Rows with no data are omitted, not blanked. */
export function drawerFacts(tx: Transaction, evidence: PaymentEvidence): DrawerFact[] {
  const { receipt, approval } = evidence;
  const facts: DrawerFact[] = [
    { label: "Amount", value: formatAmount(tx.amount, tx.asset) },
    { label: "Network", value: tx.network },
    { label: "Provider", value: `${tx.providerName}${tx.providerVerified ? "" : " (unverified)"}` },
    { label: "Service", value: tx.serviceName },
    { label: "Policy", value: `v${receipt?.policyVersion ?? tx.policyVersion}` },
  ];

  if (approval) {
    facts.push({ label: "Approval", value: approvalSummary(approval) });
  } else if (tx.approvalId) {
    facts.push({
      label: "Approval",
      value: tx.outcome === "AWAITING_APPROVAL" ? "Waiting for a reviewer" : tx.approvalId,
    });
  }

  const receiptHash = receipt?.receiptHash ?? tx.receiptHash;
  if (receiptHash) facts.push({ label: "Receipt hash", value: shortHash(receiptHash) });

  if (receipt) {
    facts.push({
      label: "Anchor",
      value:
        receipt.anchorStatus === "ANCHORED" && receipt.anchorReference
          ? shortHash(receipt.anchorReference)
          : receipt.anchorStatus === "FAILED"
            ? "Anchoring failed"
            : "Not anchored yet",
    });
  } else if (tx.anchorTx) {
    facts.push({ label: "Anchor", value: shortHash(tx.anchorTx) });
  }

  if (tx.txHash) facts.push({ label: "Transaction hash", value: shortHash(tx.txHash) });
  facts.push({ label: "Payment request", value: shortHash(tx.paymentRequestId ?? tx.requestHash) });
  facts.push({ label: "Correlation ID", value: tx.correlationId });
  return facts;
}
