import type { Delivery } from "@/features/developers/deliveryStatus";
import type {
  ApiAgentVault,
  ApiAccountStatus,
  ApiAgent,
  ApiApproval,
  ApiAuditTimeline,
  ApiDecisionCounts,
  ApiErrorBody,
  ApiIncident,
  ApiLinkedWallet,
  ApiMembership,
  ApiOpsStatus,
  ApiPaidService,
  ApiPolicy,
  ApiPolicyRules,
  ApiPreflightResult,
  ApiProvider,
  ApiReceipt,
  ApiReceiptBatch,
  ApiServiceHistoryEvent,
  ApiTransaction,
  ApiWalletChallenge,
  ApiWorkspaceRole,
  ApiWorkspaceQuota,
  ApiWorkspaceSummary,
  ApprovalStatus,
} from "./types";
import { PROXY_BASE_PATH } from "./upstream";

export class ApiClientError extends Error {
  readonly code: string;
  readonly correlationId: string;
  readonly status: number;

  constructor(status: number, body: ApiErrorBody["error"]) {
    super(body.message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = body.code;
    this.correlationId = body.correlationId;
  }
}

export type ApiClientOptions = {
  /**
   * Talk to this backend directly (tests, server-side use). Leave unset in the browser:
   * requests then go to the same-origin /api/aegora proxy, which holds the credential.
   */
  baseUrl?: string;
  /** Only for direct server-side calls. Never pass a secret from browser code. */
  token?: string;
  workspaceId?: string;
  /** Give up on a request after this long so a hung backend cannot leave a page loading forever. */
  timeoutMs?: number;
};

const DEFAULT_TIMEOUT_MS = 15_000;

/**
 * Thin fetch wrapper for the Nest `/v1` API.
 * Does not implement policy rules — backend remains authoritative.
 */
export class ApiClient {
  private readonly baseUrl: string;
  private readonly token: string;
  private readonly workspaceId: string;
  private readonly timeoutMs: number;

  constructor(options: ApiClientOptions = {}) {
    this.timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    // NEXT_PUBLIC_API_BASE_URL is now only the "a backend exists" switch; the browser never calls it.
    const configured = (options.baseUrl ?? process.env.NEXT_PUBLIC_API_BASE_URL ?? "").replace(/\/$/, "");
    this.baseUrl = options.baseUrl ? configured : configured ? PROXY_BASE_PATH : "";
    this.token = options.token ?? "";
    this.workspaceId = options.workspaceId ?? "ws_demo";
  }

  isConfigured(): boolean {
    return this.baseUrl.length > 0;
  }

  getBaseUrl(): string {
    return this.baseUrl;
  }

  /**
   * Dev-only: ensures the local demo workspace exists. The API refuses this route in production
   * (assertBootstrapAllowed), so production builds skip the call instead of failing every page.
   */
  async bootstrapDemo(): Promise<{
    workspaceId: string;
    userSubject: string;
    memberships?: ReadonlyArray<{ userSubject: string; role: string }>;
  } | null> {
    if (process.env.NODE_ENV === "production") return null;
    return this.request("POST", "/v1/dev/bootstrap");
  }

  /**
   * The signed-in person's latest status: whether the IdP says their email is verified, and their
   * workspaces. Reading it binds invites to a newly verified email. Needs no workspace header.
   */
  async getMe(): Promise<ApiAccountStatus> {
    return this.request("GET", "/v1/me");
  }

  /** The approval wallet linked to the signed-in user, or null. Read from `/v1/me`. */
  async getMyWallet(): Promise<ApiLinkedWallet | null> {
    const me = await this.request<{ wallet?: ApiLinkedWallet | null }>("GET", "/v1/me");
    return me.wallet ?? null;
  }

  /** Starts linking: the server returns a one-time message for `address` to sign. */
  async createWalletChallenge(address: string): Promise<ApiWalletChallenge> {
    return this.request("POST", "/v1/me/wallet/challenge", { address });
  }

  /** Finishes linking with the wallet's signature over the challenge message. */
  async linkWallet(input: { signature: string; nonce: string }): Promise<ApiLinkedWallet> {
    return this.request("POST", "/v1/me/wallet", input);
  }

  async unlinkWallet(): Promise<{ unlinked: boolean }> {
    return this.request("DELETE", "/v1/me/wallet");
  }

  async listMyWorkspaces(): Promise<ApiWorkspaceSummary[]> {
    return this.request("GET", "/v1/workspaces");
  }

  /** Workspaces the caller owns and the most they may own. Needs no workspace header. */
  async getWorkspaceQuota(): Promise<ApiWorkspaceQuota> {
    return this.request("GET", "/v1/workspaces/quota");
  }

  async createWorkspace(input: { name: string }): Promise<ApiWorkspaceSummary> {
    return this.request("POST", "/v1/workspaces", input);
  }

  async renameWorkspace(name: string): Promise<ApiWorkspaceSummary> {
    return this.request("PATCH", `/v1/workspaces/${encodeURIComponent(this.workspaceId)}`, {
      name,
    });
  }

  async deleteWorkspace(): Promise<void> {
    await this.request("DELETE", `/v1/workspaces/${encodeURIComponent(this.workspaceId)}`);
  }

  async listMembers(): Promise<ApiMembership[]> {
    return this.request("GET", `/v1/workspaces/${encodeURIComponent(this.workspaceId)}/members`);
  }

  /** Invite by email. The API binds the person's verified subject when they first sign in. */
  async addMember(input: {
    email: string;
    role: ApiWorkspaceRole;
  }): Promise<ApiMembership> {
    return this.request(
      "POST",
      `/v1/workspaces/${encodeURIComponent(this.workspaceId)}/members`,
      input,
    );
  }

  async updateMemberRole(membershipId: string, role: ApiWorkspaceRole): Promise<ApiMembership> {
    return this.request(
      "PATCH",
      `/v1/workspaces/${encodeURIComponent(this.workspaceId)}/members/${encodeURIComponent(membershipId)}`,
      { role },
    );
  }

  async removeMember(membershipId: string): Promise<void> {
    await this.request(
      "DELETE",
      `/v1/workspaces/${encodeURIComponent(this.workspaceId)}/members/${encodeURIComponent(membershipId)}`,
    );
  }

  async resendInvite(membershipId: string): Promise<ApiMembership> {
    return this.request(
      "POST",
      `/v1/workspaces/${encodeURIComponent(this.workspaceId)}/members/${encodeURIComponent(membershipId)}/resend-invite`,
    );
  }

  async listAgents(): Promise<ApiAgent[]> {
    return this.request("GET", "/v1/agents");
  }

  /** One agent in the current workspace. An unknown id is a 404 ApiClientError. */
  async getAgent(id: string): Promise<ApiAgent> {
    return this.request("GET", `/v1/agents/${encodeURIComponent(id)}`);
  }

  async createAgent(input: {
    name: string;
    walletLabel?: string;
    walletAddress?: string;
    walletProvider?: string;
    walletCustody?: "TEST_BOUNDED" | "SELF_CUSTODY" | "CUSTODIAL";
    network?: string;
  }): Promise<ApiAgent> {
    return this.request("POST", "/v1/agents", input);
  }

  /** Public metadata only. Status changes have their own routes. A wallet address is never a key. */
  async updateAgent(
    id: string,
    patch: { name?: string; walletLabel?: string; walletAddress?: string | null },
  ): Promise<ApiAgent> {
    return this.request("PATCH", `/v1/agents/${encodeURIComponent(id)}`, patch);
  }

  /** The status the caller displayed travels with the request: the API refuses the change if it moved. */
  async pauseAgent(id: string, expectedStatus?: ApiAgent["status"]): Promise<ApiAgent> {
    return this.request("POST", `/v1/agents/${id}/pause`, expectedStatus ? { expectedStatus } : undefined);
  }

  async resumeAgent(id: string, expectedStatus?: ApiAgent["status"]): Promise<ApiAgent> {
    return this.request("POST", `/v1/agents/${id}/resume`, expectedStatus ? { expectedStatus } : undefined);
  }

  async revokeAgent(id: string, expectedStatus?: ApiAgent["status"]): Promise<ApiAgent> {
    return this.request("POST", `/v1/agents/${id}/revoke`, expectedStatus ? { expectedStatus } : undefined);
  }

  async listPolicies(agentId: string): Promise<ApiPolicy[]> {
    return this.request("GET", `/v1/agents/${agentId}/policies`);
  }

  async createPolicy(
    agentId: string,
    rules: ApiPolicyRules,
  ): Promise<ApiPolicy> {
    return this.request("POST", `/v1/agents/${agentId}/policies`, { rules });
  }

  async getPolicy(id: string): Promise<ApiPolicy> {
    return this.request("GET", `/v1/policies/${id}`);
  }

  async listApiKeys(): Promise<
    Array<{
      id: string;
      name: string;
      agentId: string | null;
      scopes: string[];
      keyPrefix: string;
      createdAt: string;
      lastUsedAt: string | null;
      revokedAt: string | null;
    }>
  > {
    return this.request("GET", "/v1/api-keys");
  }

  async createApiKey(input: {
    name: string;
    agentId?: string | null;
    /** Required. The server refuses an empty list and any scope the caller does not hold. */
    scopes: readonly string[];
  }): Promise<{
    id: string;
    name: string;
    agentId: string | null;
    scopes: string[];
    keyPrefix: string;
    createdAt: string;
    lastUsedAt: string | null;
    revokedAt: string | null;
    secretKey: string;
  }> {
    return this.request("POST", "/v1/api-keys", input);
  }

  async revokeApiKey(id: string): Promise<void> {
    await this.request("DELETE", `/v1/api-keys/${encodeURIComponent(id)}`);
  }

  async listWebhooks(): Promise<
    Array<{
      id: string;
      url: string;
      events: string[];
      secretPrefix: string;
      active: boolean;
      createdAt: string;
    }>
  > {
    return this.request("GET", "/v1/webhooks");
  }

  async createWebhook(input: { url: string; events: string[] }): Promise<{
    id: string;
    url: string;
    events: string[];
    secretPrefix: string;
    active: boolean;
    createdAt: string;
    signingSecret: string;
  }> {
    return this.request("POST", "/v1/webhooks", input);
  }

  async deleteWebhook(id: string): Promise<void> {
    await this.request("DELETE", `/v1/webhooks/${encodeURIComponent(id)}`);
  }

  async listWebhookDeliveries(webhookId: string): Promise<Delivery[]> {
    return this.request("GET", `/v1/webhooks/${encodeURIComponent(webhookId)}/deliveries`);
  }

  async retryWebhookDelivery(webhookId: string, deliveryId: string): Promise<Delivery> {
    return this.request(
      "POST",
      `/v1/webhooks/${encodeURIComponent(webhookId)}/deliveries/${encodeURIComponent(deliveryId)}/retry`,
    );
  }

  async testWebhook(id: string): Promise<{
    ok: boolean;
    statusCode: number | null;
    deliveredAt: string;
  }> {
    return this.request("POST", `/v1/webhooks/${encodeURIComponent(id)}/test`);
  }

  async simulatePolicy(input: {
    rules: ApiPolicyRules;
    request: {
      amountBaseUnits: string;
      asset: string;
      network: string;
      providerId: string;
      category?: string | null;
    };
    spentTodayBaseUnits?: string;
    spentMonthBaseUnits?: string;
    requestsInLastHour?: number;
    providerVerified?: boolean;
  }): Promise<{
    decision: "ALLOW" | "REVIEW" | "BLOCK";
    reasonCodes: string[];
    policyHash: string;
    evaluatedAt: string;
  }> {
    return this.request("POST", "/v1/policies/simulate", input);
  }

  async preflight(input: {
    agentId: string;
    idempotencyKey: string;
    amountBaseUnits: string;
    asset: string;
    network: string;
    providerId: string;
    category?: string | null;
    orderId?: string;
  }): Promise<ApiPreflightResult> {
    return this.request("POST", "/v1/preflight", input);
  }

  async listApprovals(status?: ApprovalStatus): Promise<ApiApproval[]> {
    const query = status ? `?status=${encodeURIComponent(status)}` : "";
    return this.request("GET", `/v1/approvals${query}`);
  }

  async getApproval(id: string): Promise<ApiApproval> {
    return this.request("GET", `/v1/approvals/${id}`);
  }

  async getApprovalSigningPayload(id: string): Promise<{
    domain: {
      name: string;
      version: string;
      chainId: number;
      verifyingContract: string;
    };
    types: Record<string, Array<{ name: string; type: string }>>;
    primaryType: "PaymentApproval";
    message: Record<string, string>;
  }> {
    return this.request("GET", `/v1/approvals/${id}/signing-payload`);
  }

  async approve(
    id: string,
    note?: string,
    signature?: string,
  ): Promise<ApiApproval> {
    return this.request("POST", `/v1/approvals/${id}/approve`, {
      note,
      ...(signature ? { signature } : {}),
    });
  }

  async reject(id: string, note?: string): Promise<ApiApproval> {
    return this.request("POST", `/v1/approvals/${id}/reject`, { note });
  }

  async listProviders(): Promise<ApiProvider[]> {
    return this.request("GET", "/v1/providers");
  }

  async createProvider(input: {
    name: string;
    verified?: boolean;
  }): Promise<ApiProvider> {
    return this.request("POST", "/v1/providers", input);
  }

  /** Operator status: dependencies, chain, wallet balances, chain-sync and 24h payments. OWNER and ADMIN. */
  async getOpsStatus(): Promise<ApiOpsStatus> {
    return this.request("GET", "/v1/ops/status");
  }

  /** The agent's on-chain vault next to its budget. Advisory only; agents:read. */
  async getAgentVault(agentId: string): Promise<ApiAgentVault> {
    return this.request("GET", `/v1/agents/${encodeURIComponent(agentId)}/vault`);
  }

  async listServices(): Promise<ApiPaidService[]> {
    return this.request("GET", "/v1/services");
  }

  async createService(
    providerId: string,
    input: {
      externalKey: string;
      name: string;
      payTo: string;
      network: string;
      category?: string;
    },
  ): Promise<ApiPaidService> {
    return this.request("POST", `/v1/providers/${providerId}/services`, input);
  }

  async pauseService(serviceId: string): Promise<ApiPaidService> {
    return this.request("POST", `/v1/services/${serviceId}/pause`);
  }

  async resumeService(serviceId: string): Promise<ApiPaidService> {
    return this.request("POST", `/v1/services/${serviceId}/resume`);
  }

  /** Only name and category can change. payTo, network and externalKey are fixed at registration. */
  async updateService(
    serviceId: string,
    patch: { name?: string; category?: string | null },
  ): Promise<ApiPaidService> {
    return this.request("PATCH", `/v1/services/${encodeURIComponent(serviceId)}`, patch);
  }

  /** Newest first, at most 100 events. */
  async getServiceHistory(serviceId: string): Promise<ApiServiceHistoryEvent[]> {
    const body = await this.request<{ events: ApiServiceHistoryEvent[] }>(
      "GET",
      `/v1/services/${encodeURIComponent(serviceId)}/history`,
    );
    return body.events;
  }

  async settlePayment(paymentRequestId: string): Promise<ApiTransaction> {
    return this.request("POST", "/v1/payments/settle", { paymentRequestId });
  }

  /** Every decision on one UTC day (YYYY-MM-DD), including blocked requests that never reach payment. */
  async getDecisionCounts(day: string): Promise<ApiDecisionCounts> {
    return this.request("GET", `/v1/preflight/decision-counts?day=${encodeURIComponent(day)}`);
  }

  async listTransactions(): Promise<ApiTransaction[]> {
    return this.request("GET", "/v1/payments/transactions");
  }

  async getTransaction(id: string): Promise<ApiTransaction> {
    return this.request("GET", `/v1/payments/transactions/${id}`);
  }

  async listReceipts(): Promise<ApiReceipt[]> {
    return this.request("GET", "/v1/receipts");
  }

  /** Writes one Merkle root on chain for the receipts not yet anchored. Owner or Admin, batch mode only. */
  async anchorReceiptBatch(): Promise<ApiReceiptBatch> {
    return this.request("POST", "/v1/receipts/anchor-batch");
  }

  async getReceiptByPaymentRequest(
    paymentRequestId: string,
  ): Promise<ApiReceipt> {
    return this.request(
      "GET",
      `/v1/receipts/by-payment-request/${paymentRequestId}`,
    );
  }

  async getAuditTimeline(
    paymentRequestId: string,
  ): Promise<ApiAuditTimeline> {
    return this.request("GET", `/v1/audit/timeline/${paymentRequestId}`);
  }

  async listIncidents(): Promise<ApiIncident[]> {
    return this.request("GET", "/v1/risk/incidents");
  }

  /** Omit `agentId` to stop every payment in the workspace; preflight then fails closed. */
  async openIncident(input: { summary: string; agentId?: string }): Promise<ApiIncident> {
    return this.request("POST", "/v1/risk/incidents", input);
  }

  async clearIncident(id: string): Promise<ApiIncident> {
    return this.request("POST", `/v1/risk/incidents/${encodeURIComponent(id)}/clear`);
  }

  private async request<T>(
    method: string,
    path: string,
    body?: unknown,
  ): Promise<T> {
    if (!this.baseUrl) {
      throw new Error("NEXT_PUBLIC_API_BASE_URL is not set");
    }

    // Not AbortSignal.timeout(): its timer is unref'd, so a hung request would not keep the
    // process alive and the timeout could never fire (e.g. under the test runner).
    const controller = new AbortController();
    const timer = setTimeout(() => {
      controller.abort(new DOMException("The request timed out", "TimeoutError"));
    }, this.timeoutMs);

    try {
      const response = await fetch(`${this.baseUrl}${path}`, {
        method,
        headers: {
          ...(this.token ? { authorization: `Bearer ${this.token}` } : {}),
          "x-workspace-id": this.workspaceId,
          ...(body !== undefined ? { "content-type": "application/json" } : {}),
        },
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });

      if (!response.ok) {
        let payload: ApiErrorBody | null = null;
        try {
          payload = (await response.json()) as ApiErrorBody;
        } catch {
          payload = null;
        }
        if (payload?.error) {
          throw new ApiClientError(response.status, payload.error);
        }
        throw new Error(`API ${method} ${path} failed with ${response.status}`);
      }

      if (response.status === 204) {
        return undefined as T;
      }
      return (await response.json()) as T;
    } finally {
      clearTimeout(timer);
    }
  }
}

export const api = new ApiClient();
