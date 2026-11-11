export type AgentStatus = "ACTIVE" | "PAUSED" | "REVOKED";
export type Decision = "ALLOW" | "REVIEW" | "BLOCK";
export type ApprovalStatus = "PENDING" | "APPROVED" | "REJECTED" | "EXPIRED";
export type PolicyStatus = "ACTIVE" | "SUPERSEDED";

export type ApiAgent = {
  id: string;
  workspaceId: string;
  name: string;
  status: AgentStatus;
  walletLabel: string | null;
  network: string | null;
  createdAt: string;
  updatedAt: string;
  pausedAt: string | null;
  revokedAt: string | null;
};

export type ApiPolicyRules = {
  dailyBudgetBaseUnits: string;
  monthlyBudgetBaseUnits: string | null;
  perTransactionMaxBaseUnits: string;
  approvalThresholdBaseUnits: string;
  allowedAssets: string[];
  allowedNetworks: string[];
  providerAllowlist: string[];
  providerDenylist: string[];
  allowedCategories: string[];
  velocityLimitPerHour: number | null;
  activeFrom: string | null;
  expiresAt: string | null;
};

export type ApiPolicy = {
  id: string;
  agentId: string;
  workspaceId: string;
  version: number;
  status: PolicyStatus;
  rules: ApiPolicyRules;
  policyHash: string;
  supersedesPolicyId: string | null;
  activeFrom: string | null;
  expiresAt: string | null;
  createdBySubject: string;
  createdAt: string;
};

export type ApiPreflightResult = {
  requestId: string;
  decisionId: string;
  decision: Decision;
  reasonCodes: string[];
  policyId: string;
  policyVersion: number;
  policyHash: string;
  approvalId: string | null;
  evaluatedAt: string;
  correlationId: string | null;
};

export type ApiApproval = {
  id: string;
  workspaceId: string;
  agentId: string;
  paymentRequestId: string;
  policyDecisionId: string;
  amountBaseUnits: string;
  asset: string;
  network: string;
  providerId: string;
  category: string | null;
  reasonCodes: string[];
  policyVersion: number;
  policyHash: string;
  status: ApprovalStatus;
  expiresAt: string;
  decidedBySubject: string | null;
  decidedAt: string | null;
  decisionNote: string | null;
  createdAt: string;
};

export type ApiErrorBody = {
  error: {
    code: string;
    message: string;
    correlationId: string;
  };
};
