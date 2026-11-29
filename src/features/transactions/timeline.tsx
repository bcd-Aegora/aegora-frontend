import type { TimelineStep } from "@/components/ui/Timeline";
import { DECISION_META, REASON_COPY } from "@/lib/domain/decision";
import { formatAmount, formatUtc, shortHash } from "@/lib/format";
import type { Transaction } from "./types";

const Code = ({ children }: { children: string }) => (
  <code className="rounded bg-brand-ice px-1.5 py-0.5 font-mono text-xs text-brand-indigo">
    {children}
  </code>
);

/**
 * Reconstructs request → preflight → policy/risk/trust → approval → payment → response → receipt
 * (PRD F13) from a ledger record. Presentation only; the backend owns the real audit events.
 */
export function buildTimeline(tx: Transaction): TimelineStep[] {
  const blocked = tx.decision === "BLOCK";
  const review = tx.decision === "REVIEW";
  const paid = tx.outcome === "SETTLED";
  const approvalState = tx.decision === null
    ? "unknown"
    : !review
    ? "skipped"
    : tx.outcome === "AWAITING_APPROVAL"
      ? "pending"
      : tx.outcome === "REJECTED" || tx.outcome === "EXPIRED"
        ? "failed"
        : "done";

  return [
    {
      id: "request",
      title: "Request received",
      state: "done",
      detail: (
        <>
          {tx.agentName} asked to pay {formatAmount(tx.amount, tx.asset)} to {tx.providerName} for{" "}
          {tx.serviceName} on {tx.network}. {formatUtc(tx.requestedAt)}
        </>
      ),
    },
    {
      id: "preflight",
      title: tx.decision === null ? "Preflight: decision not recorded" : `Preflight: ${DECISION_META[tx.decision].label.toUpperCase()}`,
      state: tx.decision === null ? "unknown" : blocked ? "failed" : "done",
      detail: (
        <ul className="grid gap-0.5">
          {tx.reasonCodes.map((code) => (
            <li key={code}>
              <Code>{code}</Code> {REASON_COPY[code]}
            </li>
          ))}
        </ul>
      ),
    },
    {
      id: "checks",
      title: `Policy v${tx.policyVersion}, risk and trust checked`,
      state: "done",
      detail: (
        <>
          Provider {tx.providerVerified ? "verified" : "not verified"}. {tx.riskNote}
        </>
      ),
    },
    {
      id: "approval",
      title: !review
        ? "Human approval"
        : tx.outcome === "AWAITING_APPROVAL"
          ? "Waiting for a reviewer"
          : tx.outcome === "REJECTED"
            ? "Rejected by a reviewer"
            : tx.outcome === "EXPIRED"
              ? "Approval expired"
              : "Approved by a reviewer",
      state: approvalState,
      detail: !review
        ? "Not required for this decision."
        : tx.approvedBy
          ? `${tx.approvedBy} · ${tx.approvalId}`
          : tx.approvalId,
    },
    {
      id: "payment",
      title: "Payment",
      state: paid ? "done" : tx.outcome === "APPROVED_SETTLING" ? "pending" : tx.outcome === "UNKNOWN_SETTLEMENT" ? "unknown" : "skipped",
      detail: paid && tx.txHash ? (
        <>
          {formatAmount(tx.amount, tx.asset)} sent on {tx.network}. <Code>{shortHash(tx.txHash)}</Code>
        </>
      ) : tx.outcome === "APPROVED_SETTLING" ? (
        "Approved. Waiting for the backend to submit the payment."
      ) : tx.outcome === "UNKNOWN_SETTLEMENT" ? (
        "The backend could not confirm whether settlement completed. Check receipt evidence before anyone resends."
      ) : (
        "No payment was made."
      ),
    },
    {
      id: "response",
      title: "Service response",
      state: paid ? "done" : "skipped",
      detail: paid && tx.responseHash ? (
        <>
          Response hash <Code>{shortHash(tx.responseHash)}</Code>
        </>
      ) : undefined,
    },
    {
      id: "receipt",
      title: "Receipt and on-chain evidence",
      state: paid ? "done" : "skipped",
      detail: paid && tx.receiptHash ? (
        <>
          Receipt <Code>{shortHash(tx.receiptHash)}</Code>
          {tx.anchorTx ? (
            <>
              {" "}
              anchored in <Code>{shortHash(tx.anchorTx)}</Code>
            </>
          ) : null}
        </>
      ) : undefined,
    },
  ];
}
