import type { ProviderReliability, Service } from "./types";

/**
 * Demo only: attach each provider's reliability record to its services.
 * Providers with no record get `undefined`. Live catalog rows never go through this,
 * because the API has no metrics yet and the browser must not invent them.
 */
export function attachReliability(
  services: readonly Service[],
  reliability: readonly ProviderReliability[],
): Service[] {
  const byProvider = new Map(reliability.map((record) => [record.providerName, record]));
  return services.map((service) => {
    const match = byProvider.get(service.providerName);
    return match ? { ...service, reliability: match } : service;
  });
}

/** A record with `paidRequests` of 0 has nothing to report yet, so it counts as no history. */
export function hasHistory(reliability: ProviderReliability | undefined): reliability is ProviderReliability {
  return reliability !== undefined && reliability.paidRequests > 0;
}

export function describeIncidents(count: number): string {
  if (count === 0) return "No incidents recorded.";
  return `${count} incident${count === 1 ? "" : "s"} recorded.`;
}

/** Bar fill for a success-rate string such as "99.4%". Anything unparseable is 0. */
export function successBarWidth(rate: string): number {
  const value = Number.parseFloat(rate);
  return Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 0;
}
