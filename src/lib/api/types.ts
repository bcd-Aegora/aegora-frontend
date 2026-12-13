/**
 * Stable API aliases over the OpenAPI-generated schema (A-08).
 * Regenerate with `npm run openapi:sync` (or `openapi:generate` after copying the JSON).
 */
import type { components } from "./generated/schema";

type Schemas = components["schemas"];

/** Make every key required and drop `undefined` (responses always send the key). */
type Present<T> = {
  [K in keyof T]-?: Exclude<T[K], undefined>;
};

export type AgentStatus = Schemas["AgentResponseDto"]["status"];
export type Decision = Schemas["PreflightResponseDto"]["decision"];
export type ApprovalStatus = Schemas["ApprovalResponseDto"]["status"];
export type PolicyStatus = Schemas["PolicyResponseDto"]["status"];

export type ApiAgent = Schemas["AgentResponseDto"];

/** Normalized policy rules as returned on policy responses. */
export type ApiPolicyRules = Present<Schemas["PolicyRulesDto"]>;

export type ApiPolicy = Omit<Schemas["PolicyResponseDto"], "rules"> & {
  rules: ApiPolicyRules;
};

export type ApiPreflightResult = Schemas["PreflightResponseDto"];
export type ApiDecisionCounts = Schemas["DecisionCountsResponseDto"];

export type ApiApproval = Schemas["ApprovalResponseDto"];

export type ApiSettlePayment = Schemas["SettlePaymentDto"];
export type ApiTransaction = Schemas["TransactionResponseDto"];
export type TransactionStatus = ApiTransaction["status"];

export type ApiProvider = Schemas["ProviderResponseDto"];
export type ApiPaidService = Schemas["PaidServiceResponseDto"];
export type ApiServiceHistoryEvent = Schemas["ServiceHistoryEventDto"];
export type ProviderStatus = ApiProvider["status"];
export type ServiceStatus = ApiPaidService["status"];

export type ApiReceipt = Schemas["ReceiptResponseDto"];
export type ApiReceiptBatch = Schemas["ReceiptBatchResponseDto"];
export type ApiAuditTimeline = Schemas["AuditTimelineResponseDto"];
export type ApiIncident = Schemas["IncidentResponseDto"];

export type ApiErrorBody = Schemas["ApiErrorResponseDto"];

/** Slice C membership APIs (generated from the backend OpenAPI). */
export type ApiWorkspaceSummary = Schemas["WorkspaceSummaryDto"];

export type ApiWorkspaceQuota = Schemas["WorkspaceQuotaDto"];

/** `GET /v1/me`: live email verification and the caller's workspaces. */
export type ApiAccountStatus = Schemas["AccountStatusDto"];

export type ApiMembership = Schemas["MembershipResponseDto"];

export type ApiWorkspaceRole = ApiMembership["role"];

/**
 * Result of the invite email on member creation. `sent` means the provider accepted it
 * (not delivered); anything else means the owner should share the message manually.
 */
export type ApiInviteEmailOutcome = NonNullable<ApiMembership["inviteEmail"]>;

/** On-chain approver registration of a linked wallet, derived from chain-sync jobs (ADR-0018 B5). */
export type ApproverStatus = "none" | "pending" | "active" | "failed";

/** The signed-in user's linked approval wallet (`/v1/me/wallet`). */
export type ApiLinkedWallet = { address: string; approverStatus: ApproverStatus };

/** A one-time sign-in message the wallet signs to prove it controls the address. */
export type ApiWalletChallenge = { nonce: string; message: string; expiresAt: string };

/** GET /v1/ops/status (OWNER, ADMIN). Balances are integer strings; addresses are public. */
export type OpsSeverity = "critical" | "warning";
export type OpsOverall = "ok" | "warning" | "critical";

export type ApiOpsIssue = {
  severity: OpsSeverity;
  code: string;
  title: string;
  action: string;
};

export type ApiOpsWalletRole = "REGISTRAR" | "PAYMENT_AUTHORIZER" | "SETTLEMENT_SIGNER" | "FUND_MANAGER";

export type ApiOpsWallet = {
  role: ApiOpsWalletRole;
  address: string;
  nativeWei: string;
  usdcBaseUnits: string | null;
};

export type ApiOpsStatus = {
  overall: OpsOverall;
  checkedAt: string;
  issues: ApiOpsIssue[];
  dependencies: { name: string; kind: string; status: string; detail?: string }[];
  chain: {
    configured: boolean;
    reachable: boolean;
    error?: string;
    chainId?: number;
    blockNumber?: number;
    blockAgeSeconds?: number;
    wallets: ApiOpsWallet[];
    autoFundCapBaseUnits: string | null;
  };
  chainSync: {
    pending: number;
    processing: number;
    failed: number;
    stuck: number;
    oldestOpenCreatedAt: string | null;
  };
  payments: {
    windowHours: number;
    byStatus: Record<"CREATED" | "SUBMITTED" | "SETTLED" | "FAILED" | "UNCERTAIN", number>;
    uncertain: {
      id: string;
      paymentRequestId: string;
      amountBaseUnits: string;
      asset: string;
      createdAt: string;
    }[];
    /** Absent from an older API. */
    stuckSubmitted?: number;
  };
  /** Absent from an older API. */
  webhooks?: { failed: number; retrying: number };
};

/** GET /v1/agents/:id/vault. Advisory: preflight still decides. Amounts are base-unit strings. */
export type ApiAgentVaultIssue = {
  severity: "critical" | "warning";
  code: string;
  asset: string | null;
  title: string;
  action: string;
};

export type ApiAgentVaultAsset = {
  symbol: string;
  address: string;
  balanceBaseUnits: string;
  dailyLimitBaseUnits: string;
  spentTodayBaseUnits: string;
  remainingTodayBaseUnits: string;
  spendableNowBaseUnits: string;
};

export type ApiAgentVault = {
  agentId: string;
  checkedAt: string;
  availability: "ok" | "not_configured" | "unreachable";
  detail?: string;
  vault: {
    chainId: number;
    vaultAddress: string;
    vaultPaused: boolean;
    agentStatus: "NONE" | "ACTIVE" | "PAUSED" | "REVOKED";
    revokedLocally: boolean;
  } | null;
  policy: { version: number; dailyBudgetBaseUnits: string; perTransactionMaxBaseUnits: string } | null;
  autoFundCapBaseUnits: string | null;
  assets: ApiAgentVaultAsset[];
  issues: ApiAgentVaultIssue[];
  dailyResetAt: string | null;
};
