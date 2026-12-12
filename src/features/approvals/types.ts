import type { ReasonCode } from "@/lib/domain/decision";

export type ApprovalStatus = "PENDING" | "APPROVED" | "REJECTED" | "EXPIRED";

/** Mirrors the planned approval_requests record (PRD F07). Demo values only. */
export type ApprovalRequest = {
  id: string;
  transactionId: string;
  /** Absent only on sample rows saved before it existed. */
  agentId?: string;
  agentName: string;
  providerName: string;
  providerVerified: boolean;
  serviceName: string;
  amount: string;
  /** Exact amount in integer base units, for settling. Absent on sample rows. */
  amountBaseUnits?: string;
  asset: string;
  network: string;
  recipient: string;
  reasonCodes: ReasonCode[];
  policyVersion: number;
  riskFlags: string[];
  requestedAt: string;
  expiresAt: string;
  status: ApprovalStatus;
  decidedBy?: string;
  decidedAt?: string;
  decisionNote?: string;
};
