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
export type ApiAuditTimeline = Schemas["AuditTimelineResponseDto"];
export type ApiIncident = Schemas["IncidentResponseDto"];

export type ApiErrorBody = Schemas["ApiErrorResponseDto"];

/** Slice C membership APIs (hand-typed until the next OpenAPI sync). */
export type ApiWorkspaceRole = "OWNER" | "ADMIN" | "DEVELOPER" | "REVIEWER";

export type ApiWorkspaceSummary = {
  id: string;
  name: string;
  role: ApiWorkspaceRole;
};

export type ApiMembership = {
  id: string;
  workspaceId: string;
  userSubject: string | null;
  email: string | null;
  role: ApiWorkspaceRole;
  status: "pending" | "active";
  createdAt: string;
};
