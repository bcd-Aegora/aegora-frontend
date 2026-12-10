export type PolicyRules = {
  dailyBudget: string;
  perTxMax: string;
  approvalThreshold: string;
  asset: string;
  network: string;
  providerRule: string;
  categories: string;
  velocityLimitPerHour: number | null;
  expiresAt: string;
};

export type PolicyVersion = {
  version: number;
  status: "ACTIVE" | "SUPERSEDED" | "RETIRED";
  publishedAt: string;
  publishedBy: string;
  hash: string;
  /** Anchored on-chain as a commitment (evidence only, not spend control). */
  anchored: boolean;
  note: string;
  rules: PolicyRules;
};

export type AgentPolicy = {
  agentId: string;
  agentName: string;
  agentStatus: "ACTIVE" | "PAUSED" | "REVOKED";
  /** Newest first. Versions are immutable. */
  versions: PolicyVersion[];
};
