import type { Transaction } from "./types";

/** Display-only payment/approval position derived from ledger fields. Not authorization. */
export type JourneyStage =
  | "DRAFT"
  | "POLICY_EVALUATED"
  | "AWAITING_APPROVAL"
  | "SETTLING"
  | "SETTLED"
  | "FAILED"
  | "UNKNOWN_SETTLEMENT";

export type JourneyAction =
  | "REQUEST_APPROVAL"
  | "APPROVE_OR_REJECT"
  | "VIEW_EVIDENCE"
  | "NONE";

const PRIMARY_ACTION: Record<JourneyStage, JourneyAction> = {
  DRAFT: "NONE",
  POLICY_EVALUATED: "REQUEST_APPROVAL",
  AWAITING_APPROVAL: "APPROVE_OR_REJECT",
  SETTLING: "VIEW_EVIDENCE",
  SETTLED: "VIEW_EVIDENCE",
  FAILED: "NONE",
  // The UI has no retry control; an unknown settlement is reconciled from evidence, never blindly resent.
  UNKNOWN_SETTLEMENT: "VIEW_EVIDENCE",
};

/** Banner copy for rows whose settlement is unconfirmed. Names the next action; offers no retry. */
export const UNKNOWN_SETTLEMENT_NOTICE = {
  title: "Settlement status is unknown",
  description:
    "We could not confirm whether these payments settled, so funds may or may not have moved. Open the payment and review its receipt and on-chain evidence. Do not resend until a reconciliation confirms the outcome, and ask a workspace admin if the evidence is missing.",
} as const;

/** Maps a ledger row outcome to the shared journey stage vocabulary. */
export function getJourneyStage(tx: Transaction): JourneyStage {
  if (tx.outcome === "SETTLED") return "SETTLED";
  if (tx.outcome === "REFUSED" || tx.outcome === "REJECTED" || tx.outcome === "EXPIRED") return "FAILED";
  if (tx.outcome === "APPROVED_SETTLING") return "SETTLING";
  if (tx.outcome === "AWAITING_APPROVAL") return "AWAITING_APPROVAL";
  if (tx.outcome === "UNKNOWN_SETTLEMENT") return "UNKNOWN_SETTLEMENT";
  return "UNKNOWN_SETTLEMENT";
}

/** Suggested primary CTA for a stage. UX hint only; backend actions stay authoritative. */
export function getPrimaryAction(stage: JourneyStage): JourneyAction {
  return PRIMARY_ACTION[stage];
}