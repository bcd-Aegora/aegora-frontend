import type { StatusTone } from "@/components/ui/StatusBadge";

/** Preflight outcomes. REVIEW is never treated as ALLOW. */
export type Decision = "ALLOW" | "REVIEW" | "BLOCK";

export const DECISION_META: Record<
  Decision,
  { label: string; tone: StatusTone; summary: string }
> = {
  ALLOW: { label: "Allow", tone: "success", summary: "Within policy. The payment can proceed." },
  REVIEW: {
    label: "Review",
    tone: "warning",
    summary: "A person must decide first. Nothing settles meanwhile.",
  },
  BLOCK: { label: "Block", tone: "danger", summary: "Outside policy. The payment is refused." },
};

/** Stable machine codes from the backend (see aegora-docs PRD F05). Copy is for people. */
export type ReasonCode =
  | "AGENT_INACTIVE"
  | "POLICY_EXPIRED"
  | "ASSET_NOT_ALLOWED"
  | "NETWORK_NOT_ALLOWED"
  | "CATEGORY_NOT_ALLOWED"
  | "PROVIDER_BLOCKED"
  | "PROVIDER_NOT_VERIFIED"
  | "PER_TX_LIMIT_EXCEEDED"
  | "DAILY_BUDGET_EXCEEDED"
  | "MONTHLY_BUDGET_EXCEEDED"
  | "VELOCITY_LIMIT_EXCEEDED"
  | "DUPLICATE_REQUEST"
  | "MATERIAL_AMOUNT_CHANGE"
  | "MATERIAL_RECIPIENT_CHANGE"
  | "REPEATED_FAILURES"
  | "INCIDENT_ACTIVE"
  | "APPROVAL_REQUIRED"
  | "ALLOW_WITHIN_POLICY";

export const REASON_COPY: Record<ReasonCode, string> = {
  AGENT_INACTIVE: "The agent is paused or revoked.",
  POLICY_EXPIRED: "The policy is outside its active window.",
  ASSET_NOT_ALLOWED: "This asset is not allowed by the policy.",
  NETWORK_NOT_ALLOWED: "This network is not allowed by the policy.",
  CATEGORY_NOT_ALLOWED: "This service category is not allowed by the policy.",
  PROVIDER_BLOCKED: "The provider is blocked or not on the allow list.",
  PROVIDER_NOT_VERIFIED: "The provider has not been verified.",
  PER_TX_LIMIT_EXCEEDED: "The amount is above the per-transaction maximum.",
  DAILY_BUDGET_EXCEEDED: "The agent's daily budget would be exceeded.",
  MONTHLY_BUDGET_EXCEEDED: "The agent's monthly budget would be exceeded.",
  VELOCITY_LIMIT_EXCEEDED: "Too many requests in a short window.",
  DUPLICATE_REQUEST:
    "This purchase was already submitted and has been paid, may have been paid, or can still be paid. Without an order ID, a payment blocks an identical request for 24 hours.",
  MATERIAL_AMOUNT_CHANGE:
    "The amount changed by 20% or more versus the last accepted request to the same provider in the last 24 hours. A person must review.",
  MATERIAL_RECIPIENT_CHANGE:
    "The payment destination (payTo) changed versus the last accepted request to the same provider in the last 24 hours. The payment is refused.",
  REPEATED_FAILURES:
    "Too many failed settlements recently. Payments are blocked until the failure rate cools down.",
  INCIDENT_ACTIVE:
    "An operational incident is active for this agent or workspace. Payments are blocked until it is cleared.",
  APPROVAL_REQUIRED: "The amount is above the approval threshold.",
  ALLOW_WITHIN_POLICY: "Every rule in the policy passed.",
};
