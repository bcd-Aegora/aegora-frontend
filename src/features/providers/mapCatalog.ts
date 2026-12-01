import type { ApiPaidService, ApiProvider } from "@/lib/api/types";
import type { Service } from "./types";

const NETWORK_LABELS: Record<string, string> = {
  "eip155:84532": "Base Sepolia",
  "eip155:8453": "Base",
};

/** Map backend catalog rows into the console Service view model. */
export function mapCatalogToServices(
  providers: readonly ApiProvider[],
  services: readonly ApiPaidService[],
): Service[] {
  const byId = new Map(providers.map((p) => [p.id, p]));
  return services.map((row) => {
    const provider = byId.get(row.providerId);
    return {
      id: row.id,
      providerName: provider?.name ?? "Unknown provider",
      verification: provider?.verified ? "VERIFIED" : "UNVERIFIED",
      name: row.name,
      category: row.category ? titleCase(row.category) : "General",
      categoryRaw: row.category,
      endpoint: `catalog://${row.externalKey}`,
      // Price/asset metrics are not on the V1 paid-service record yet.
      price: "—",
      asset: "USDC",
      network: NETWORK_LABELS[row.network] ?? row.network,
      health: deriveHealth(row.status, row.settledCount, row.failedCount),
      successRate: formatSuccessRate(row.settledCount, row.failedCount),
      settledCount: row.settledCount,
      failedCount: row.failedCount,
      allowed: row.status === "ACTIVE",
      // Policy coverage is per agent and decided by the backend; the catalog does not claim it.
      externalKey: row.externalKey,
      payTo: row.payTo,
      apiStatus: row.status,
    };
  });
}

function deriveHealth(
  status: ApiPaidService["status"],
  settled: number,
  failed: number,
): Service["health"] {
  if (status === "PAUSED" || status === "REVOKED") return "DOWN";
  const total = settled + failed;
  if (total >= 3 && failed / total >= 0.5) return "DEGRADED";
  return "HEALTHY";
}

/** Merge an edit response into one catalog row. Only name and category change; metrics and status stay as loaded. */
export function applyServiceUpdate(service: Service, row: ApiPaidService): Service {
  return {
    ...service,
    name: row.name,
    category: row.category ? titleCase(row.category) : "General",
    categoryRaw: row.category,
  };
}

function titleCase(value: string): string {
  if (!value) return value;
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function formatSuccessRate(settled: number, failed: number): string {
  const total = settled + failed;
  if (total <= 0) return "—";
  return `${((settled / total) * 100).toFixed(1)}%`;
}
