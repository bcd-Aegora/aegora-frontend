import type { ListingQuery } from "./approvalListing";

/**
 * Reviewer shortcuts over fields the approval queue really has (status, expiry, risk flags).
 */
export type ApprovalViewPreset = "NEEDS_ACTION" | "EXPIRING_SOON" | "HIGH_RISK";

export const APPROVAL_VIEW_PRESET_LABELS: Record<ApprovalViewPreset, string> = {
  NEEDS_ACTION: "Needs action",
  EXPIRING_SOON: "Expiring soon",
  HIGH_RISK: "High risk",
};

export function applyApprovalPreset(preset: ApprovalViewPreset): ListingQuery {
  if (preset === "EXPIRING_SOON") {
    return { search: "", risk: "ALL", sort: "EXPIRY" };
  }
  if (preset === "HIGH_RISK") {
    return { search: "", risk: "FLAGGED", sort: "DEFAULT" };
  }
  // Needs action = waiting queue default order (PENDING rows only live in the waiting list).
  return { search: "", risk: "ALL", sort: "DEFAULT" };
}
