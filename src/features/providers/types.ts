export type Verification = "VERIFIED" | "PENDING" | "UNVERIFIED";
export type Health = "HEALTHY" | "DEGRADED" | "DOWN";

export type Service = {
  id: string;
  providerName: string;
  verification: Verification;
  name: string;
  category: string;
  /** The category exactly as the API stores it (null when none). Used to prefill the edit form. */
  categoryRaw?: string | null;
  endpoint: string;
  price: string;
  asset: string;
  network: string;
  health: Health;
  /** Part of the planned service_metrics view. Illustrative. */
  successRate: string;
  /** Live catalog settlement counters (0 when unused). */
  settledCount?: number;
  failedCount?: number;
  allowed: boolean;
  /**
   * Demo data only: at least one active policy mentions this provider/category.
   * Undefined means unknown (live rows): coverage is decided per payment by each agent's policy.
   */
  coveredByPolicy?: boolean;
  /** Present when loaded from the API catalog. */
  externalKey?: string;
  payTo?: string;
  apiStatus?: "ACTIVE" | "PAUSED" | "REVOKED";
  /** Provider-level reliability. Demo data only; undefined for live catalog rows until the API supplies metrics. */
  reliability?: ProviderReliability;
};

export type ProviderReliability = {
  providerName: string;
  verification: Verification;
  health: Health;
  successRate: string;
  medianResponse: string;
  paidRequests: number;
  incidents: number;
  lastChecked: string;
};
