import type { ApprovalRequest } from "./types";

/**
 * How long an approved request can still be paid, counted from the decision.
 * Mirrors backend `APPROVAL_SETTLEMENT_TTL_MS`. UX only: the backend refuses a late settle itself.
 */
export const APPROVAL_SETTLE_WINDOW_MS = 60 * 60 * 1000;

/** When an approved request stops being payable, or null if it never can be from here. */
export function settleDeadline(entry: Pick<ApprovalRequest, "status" | "decidedAt">): Date | null {
  if (entry.status !== "APPROVED" || !entry.decidedAt) return null;
  const decided = Date.parse(entry.decidedAt);
  if (Number.isNaN(decided)) return null;
  return new Date(decided + APPROVAL_SETTLE_WINDOW_MS);
}

/** True while an approved request is inside its settle window. */
export function isSettleable(
  entry: Pick<ApprovalRequest, "status" | "decidedAt" | "amountBaseUnits">,
  now: Date = new Date(),
): boolean {
  if (!entry.amountBaseUnits) return false;
  const deadline = settleDeadline(entry);
  return deadline !== null && now.getTime() < deadline.getTime();
}
