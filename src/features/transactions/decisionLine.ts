import type { Transaction } from "./types";

export type StepState = "done" | "pending" | "skipped" | "failed" | "unknown";

export type DecisionLineStep = {
  id: "request" | "policy" | "decision" | "approval" | "settlement" | "receipt";
  label: string;
  state: StepState;
  note?: string;
};

const DECISION_LABEL = { ALLOW: "Allowed", REVIEW: "Held for review", BLOCK: "Blocked" } as const;
const NO_FUNDS = "No funds moved";

/**
 * How far one ledger row got. Built only from fields already on the row; a step the ledger
 * cannot confirm is "unknown", never "done". Display only: the backend decided the payment.
 */
export function buildDecisionLine(tx: Transaction): DecisionLineStep[] {
  return [
    { id: "request", label: "Request", state: "done" },
    policyStep(tx),
    decisionStep(tx),
    approvalStep(tx),
    settlementStep(tx),
    receiptStep(tx),
  ];
}

/**
 * True only when the ledger confirms the whole path: settled, not blocked, and no step waiting,
 * failed or unknown. Summary lists fold the step line away for these rows and keep it for the rest.
 */
export function isCleanlySettled(tx: Transaction): boolean {
  return (
    tx.outcome === "SETTLED" &&
    tx.decision !== "BLOCK" &&
    buildDecisionLine(tx).every((step) => step.state === "done" || step.state === "skipped")
  );
}

/** A row with no recorded decision is "unknown": it is never shown as allowed. */
function decisionStep(tx: Transaction): DecisionLineStep {
  const id = "decision" as const;
  if (tx.decision === null) return { id, label: "Decision", state: "unknown", note: "Not recorded" };
  return { id, label: DECISION_LABEL[tx.decision], state: "done" };
}

/** The mapper turns a missing policy version into 0, so 0 means the ledger did not record one. */
function policyStep(tx: Transaction): DecisionLineStep {
  const id = "policy" as const;
  if (tx.policyVersion > 0) return { id, label: `Policy v${tx.policyVersion}`, state: "done" };
  return { id, label: "Policy", state: "unknown", note: "Not recorded" };
}

function approvalStep(tx: Transaction): DecisionLineStep {
  const id = "approval" as const;
  if (tx.decision === null) return { id, label: "Approval", state: "unknown", note: "Not recorded" };
  if (tx.decision === "ALLOW") return { id, label: "Approval", state: "skipped", note: "Not needed" };
  if (tx.decision === "BLOCK") return { id, label: "Approval", state: "skipped" };
  switch (tx.outcome) {
    case "AWAITING_APPROVAL":
      return { id, label: "Approval", state: "pending", note: "Waiting" };
    case "APPROVED_SETTLING":
    case "UNKNOWN_SETTLEMENT":
    case "SETTLED":
      return { id, label: "Approval", state: "done", note: "Approved" };
    case "REJECTED":
      return { id, label: "Approval", state: "failed", note: "Rejected" };
    case "EXPIRED":
      return { id, label: "Approval", state: "failed", note: "Expired" };
    default:
      return { id, label: "Approval", state: "skipped" };
  }
}

function settlementStep(tx: Transaction): DecisionLineStep {
  const id = "settlement" as const;
  switch (tx.outcome) {
    case "SETTLED":
      return { id, label: "Settlement", state: "done", note: "Settled" };
    case "APPROVED_SETTLING":
      return { id, label: "Settlement", state: "pending", note: "Settling" };
    case "AWAITING_APPROVAL":
      return { id, label: "Settlement", state: "pending", note: "Waiting for approval" };
    case "UNKNOWN_SETTLEMENT":
      return { id, label: "Settlement", state: "unknown", note: "Status not confirmed" };
    default:
      return { id, label: "Settlement", state: "skipped", note: NO_FUNDS };
  }
}

function receiptStep(tx: Transaction): DecisionLineStep {
  const id = "receipt" as const;
  if (tx.receiptHash) return { id, label: "Receipt", state: "done", note: "Issued" };
  if (tx.outcome === "SETTLED" || tx.outcome === "UNKNOWN_SETTLEMENT") {
    return { id, label: "Receipt", state: "unknown", note: "Not in ledger" };
  }
  return { id, label: "Receipt", state: "skipped" };
}
