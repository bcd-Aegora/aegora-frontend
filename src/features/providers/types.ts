export type Verification = "VERIFIED" | "PENDING" | "UNVERIFIED";
export type Health = "HEALTHY" | "DEGRADED" | "DOWN";

export type Service = {
  id: string;
  providerName: string;
  verification: Verification;
  name: string;
  category: string;
  endpoint: string;
  price: string;
  asset: string;
  network: string;
  health: Health;
  /** Part of the planned service_metrics view. Illustrative. */
  successRate: string;
  allowed: boolean;
  /** At least one active policy mentions this provider/category. */
  coveredByPolicy: boolean;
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
