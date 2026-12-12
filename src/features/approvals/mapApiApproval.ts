import type { ApiAgent, ApiApproval, ApiPaidService, ApiProvider } from "@/lib/api/types";
import type { ReasonCode } from "@/lib/domain/decision";
import { baseUnitsToDisplay } from "@/lib/money";
import type { ApprovalRequest } from "./types";

const KNOWN_REASONS = new Set<ReasonCode>([
  "AGENT_INACTIVE",
  "POLICY_EXPIRED",
  "ASSET_NOT_ALLOWED",
  "NETWORK_NOT_ALLOWED",
  "CATEGORY_NOT_ALLOWED",
  "PROVIDER_BLOCKED",
  "PROVIDER_NOT_VERIFIED",
  "PER_TX_LIMIT_EXCEEDED",
  "DAILY_BUDGET_EXCEEDED",
  "MONTHLY_BUDGET_EXCEEDED",
  "VELOCITY_LIMIT_EXCEEDED",
  "DUPLICATE_REQUEST",
  "MATERIAL_AMOUNT_CHANGE",
  "MATERIAL_RECIPIENT_CHANGE",
  "REPEATED_FAILURES",
  "INCIDENT_ACTIVE",
  "APPROVAL_REQUIRED",
  "ALLOW_WITHIN_POLICY",
]);

function asReasonCodes(codes: string[]): ReasonCode[] {
  return codes.filter((code): code is ReasonCode =>
    KNOWN_REASONS.has(code as ReasonCode),
  );
}

/** Lookups that turn ids into names. Optional: without them the ids are shown as before. */
export type ApprovalNames = {
  agents?: readonly ApiAgent[];
  services?: readonly ApiPaidService[];
  providers?: readonly ApiProvider[];
};

/** Map Nest approval rows into the console ApprovalRequest shape. */
export function mapApiApproval(row: ApiApproval, names: ApprovalNames = {}): ApprovalRequest {
  const agent = names.agents?.find((a) => a.id === row.agentId);
  const service =
    names.services?.find((s) => s.externalKey === row.providerId) ??
    names.services?.find((s) => s.id === row.providerId);
  const provider = names.providers?.find((p) => p.id === (service?.providerId ?? row.providerId));
  return {
    id: row.id,
    transactionId: row.paymentRequestId,
    agentId: row.agentId,
    agentName: agent?.name ?? row.agentId,
    providerName: provider?.name ?? service?.name ?? row.providerId,
    providerVerified: provider?.verified ?? false,
    serviceName: service?.name ?? row.category ?? row.providerId,
    amount: baseUnitsToDisplay(row.amountBaseUnits),
    amountBaseUnits: row.amountBaseUnits,
    asset: row.asset,
    network: row.network,
    recipient: row.providerId,
    reasonCodes: asReasonCodes(row.reasonCodes),
    policyVersion: row.policyVersion,
    riskFlags: [],
    requestedAt: row.createdAt,
    expiresAt: row.expiresAt,
    status: row.status,
    decidedBy: row.decidedBySubject ?? undefined,
    decidedAt: row.decidedAt ?? undefined,
    decisionNote: row.decisionNote ?? undefined,
  };
}
