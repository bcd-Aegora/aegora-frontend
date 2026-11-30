import { REASON_COPY, type ReasonCode } from "@/lib/domain/decision";

/**
 * What a developer should do about each backend reason code. The record type makes a new code fail
 * typecheck until it has copy. Meanings live in REASON_COPY; this is the "how to fix it" column.
 */
export const REASON_FIX: Record<ReasonCode, string> = {
  AGENT_INACTIVE: "Resume the agent in Agents, or send the request from another agent.",
  POLICY_EXPIRED: "Publish a new policy version for this agent in Spending rules.",
  ASSET_NOT_ALLOWED: "Use an asset the policy allows, or add this asset to the policy.",
  NETWORK_NOT_ALLOWED: "Use an allowed network, or add this network to the policy.",
  CATEGORY_NOT_ALLOWED: "Use an allowed category, or add this category to the policy.",
  PROVIDER_BLOCKED: "Pick another provider, or allow this one in the service catalog.",
  PROVIDER_NOT_VERIFIED: "Use a verified provider, or relax the verification rule in the policy.",
  PER_TX_LIMIT_EXCEEDED: "Lower the amount, or raise the per-payment maximum in the policy.",
  DAILY_BUDGET_EXCEEDED: "Wait for the daily window to reset, or raise the daily budget in the policy.",
  MONTHLY_BUDGET_EXCEEDED: "Wait for the monthly window to reset, or raise the monthly budget in the policy.",
  VELOCITY_LIMIT_EXCEEDED: "Space requests out, or raise the request-rate limit in the policy.",
  DUPLICATE_REQUEST: "To retry the same request, reuse its idempotency key. For a different purchase, send that purchase's own order ID.",
  MATERIAL_AMOUNT_CHANGE: "Confirm the new amount with a reviewer in Approvals, or send an amount within 20% of the last accepted request.",
  MATERIAL_RECIPIENT_CHANGE: "Restore the previous catalog payTo for this provider, or treat this as a new provider intentionally after review of the catalog change.",
  REPEATED_FAILURES: "Fix the settlement failures, then retry once the failure rate has cooled down.",
  INCIDENT_ACTIVE: "An owner or admin must clear the incident (the incident banner at the top of the console).",
  APPROVAL_REQUIRED: "Wait for a reviewer to decide in Approvals. Do not retry with a new key.",
  ALLOW_WITHIN_POLICY: "Nothing to fix. Proceed with the payment.",
};

export type ReasonRow = { code: ReasonCode; meaning: string; fix: string };

export function buildReasonRows(): ReasonRow[] {
  return (Object.keys(REASON_FIX) as ReasonCode[]).map((code) => ({
    code,
    meaning: REASON_COPY[code],
    fix: REASON_FIX[code],
  }));
}

/** Case-insensitive match on code (spaces count as underscores), meaning and fix. A blank query keeps every row. */
export function filterReasonRows(rows: readonly ReasonRow[], query: string): ReasonRow[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...rows];
  const asCode = q.replace(/\s+/g, "_");
  return rows.filter(
    (row) =>
      row.code.toLowerCase().includes(asCode) ||
      row.meaning.toLowerCase().includes(q) ||
      row.fix.toLowerCase().includes(q),
  );
}
