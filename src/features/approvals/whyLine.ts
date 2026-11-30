import type { ReasonCode } from "@/lib/domain/decision";
import type { ApprovalRequest } from "./types";

/**
 * Short, one-line phrase per backend reason code, for the approval queue. The record type makes a
 * new code fail typecheck until it has copy. The long sentences live in REASON_COPY.
 */
export const REASON_HEADLINE: Record<ReasonCode, string> = {
  AGENT_INACTIVE: "Agent is paused or revoked",
  POLICY_EXPIRED: "Policy is outside its active window",
  ASSET_NOT_ALLOWED: "Asset not allowed",
  NETWORK_NOT_ALLOWED: "Network not allowed",
  CATEGORY_NOT_ALLOWED: "Category not allowed",
  PROVIDER_BLOCKED: "Provider is blocked",
  PROVIDER_NOT_VERIFIED: "Provider not verified",
  PER_TX_LIMIT_EXCEEDED: "Above the per-payment limit",
  DAILY_BUDGET_EXCEEDED: "Would exceed the daily budget",
  MONTHLY_BUDGET_EXCEEDED: "Would exceed the monthly budget",
  VELOCITY_LIMIT_EXCEEDED: "Too many requests too fast",
  DUPLICATE_REQUEST: "Duplicate request",
  MATERIAL_AMOUNT_CHANGE: "Amount changed vs the last accepted request",
  MATERIAL_RECIPIENT_CHANGE: "Payment destination changed",
  REPEATED_FAILURES: "Repeated failed settlements",
  INCIDENT_ACTIVE: "An incident is active",
  APPROVAL_REQUIRED: "Above the approval threshold",
  ALLOW_WITHIN_POLICY: "Within policy",
};

/**
 * "Why it's here": the leading backend reason plus the policy version that raised it. Formats what
 * the backend returned; never recomputes a rule. No usable reason reads as "Held for review".
 */
export function whyLine(item: Pick<ApprovalRequest, "reasonCodes" | "policyVersion">): string {
  const reasons = item.reasonCodes.filter((code) => code !== "ALLOW_WITHIN_POLICY");
  const lead = reasons[0] ? REASON_HEADLINE[reasons[0]] : "Held for review";
  const more = reasons.length > 1 ? ` +${reasons.length - 1} more` : "";
  return `${lead}${more} · policy v${item.policyVersion}`;
}
