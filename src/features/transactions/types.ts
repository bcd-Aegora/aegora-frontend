import type { Decision, ReasonCode } from "@/lib/domain/decision";

export type TxOutcome =
  | "SETTLED"
  | "AWAITING_APPROVAL"
  | "APPROVED_SETTLING"
  | "UNKNOWN_SETTLEMENT"
  | "REFUSED"
  | "REJECTED"
  | "EXPIRED";

/** Shape mirrors the planned backend transaction/receipt ledger (PRD F11). Demo values only. */
export type Transaction = {
  id: string;
  correlationId: string;
  requestedAt: string;
  /** Present on live ledger rows; demo rows match by agentName only. */
  agentId?: string;
  agentName: string;
  /** Backend payment-request id — key for audit timeline and receipt lookup. */
  paymentRequestId?: string;
  providerId?: string;
  providerName: string;
  providerVerified: boolean;
  serviceName: string;
  amount: string;
  asset: string;
  network: string;
  decision: Decision | null;
  reasonCodes: ReasonCode[];
  policyVersion: number;
  approvalId?: string;
  approvedBy?: string;
  outcome: TxOutcome;
  riskNote: string;
  txHash?: string;
  requestHash: string;
  responseHash?: string;
  receiptHash?: string;
  anchorTx?: string;
};

export type { JourneyAction, JourneyStage } from "./journeyState";
