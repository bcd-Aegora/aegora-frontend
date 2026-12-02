import type { Service } from "@/features/providers/types";

export type ProviderReliabilityRow = {
  providerName: string;
  serviceCount: number;
  settled: number;
  failed: number;
  successRate: string;
  needsAttention: boolean;
};

/**
 * Roll catalog services up by provider for Overview.
 * Success rate uses settled/(settled+failed); "—" when neither has happened yet.
 */
export function providerReliability(services: readonly Service[]): ProviderReliabilityRow[] {
  const byProvider = new Map<
    string,
    { serviceCount: number; settled: number; failed: number; needsAttention: boolean }
  >();

  for (const service of services) {
    const settled = service.settledCount ?? 0;
    const failed = service.failedCount ?? 0;
    const current = byProvider.get(service.providerName) ?? {
      serviceCount: 0,
      settled: 0,
      failed: 0,
      needsAttention: false,
    };
    current.serviceCount += 1;
    current.settled += settled;
    current.failed += failed;
    if (
      service.health !== "HEALTHY" ||
      service.apiStatus === "PAUSED" ||
      service.verification !== "VERIFIED"
    ) {
      current.needsAttention = true;
    }
    byProvider.set(service.providerName, current);
  }

  return [...byProvider.entries()]
    .map(([providerName, row]) => {
      const total = row.settled + row.failed;
      return {
        providerName,
        serviceCount: row.serviceCount,
        settled: row.settled,
        failed: row.failed,
        successRate: total > 0 ? `${((row.settled / total) * 100).toFixed(1)}%` : "—",
        needsAttention: row.needsAttention || (total >= 3 && row.failed / total >= 0.5),
      };
    })
    .sort((a, b) => a.providerName.localeCompare(b.providerName));
}
