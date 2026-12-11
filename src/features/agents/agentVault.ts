import type { ApiAgentVault, ApiAgentVaultAsset } from "@/lib/api/types";
import { baseUnitsToDisplay } from "@/lib/money";

/** USDC-style 6 decimals: the only assets the vault holds today. Display only. */
export function formatVaultAmount(baseUnits: string, symbol: string): string {
  return `${baseUnitsToDisplay(baseUnits)} ${symbol}`;
}

/** Share of today's on-chain limit already spent, 0–100. Display only. */
export function usedTodayPercent(asset: ApiAgentVaultAsset): number {
  const limit = BigInt(asset.dailyLimitBaseUnits);
  if (limit === BigInt(0)) return 0;
  const spent = BigInt(asset.spentTodayBaseUnits);
  const pct = Number((spent * BigInt(100)) / limit);
  return Math.min(100, Math.max(0, pct));
}

export type VaultCoverage =
  { kind: "covered" } | { kind: "short"; text: string } | { kind: "unknown" };

/**
 * Whether the vault can move `amountBaseUnits` of `asset` right now. Advisory: an ALLOW from
 * preflight stays an ALLOW; this only warns that settling would fail on chain.
 * Compares integer base units with BigInt, never floats.
 */
export function vaultCoverage(
  vault: ApiAgentVault,
  asset: string,
  amountBaseUnits: string,
): VaultCoverage {
  if (vault.availability !== "ok" || !/^\d+$/.test(amountBaseUnits))
    return { kind: "unknown" };
  const held = vault.assets.find(
    (a) => a.symbol.toUpperCase() === asset.toUpperCase(),
  );
  if (!held) return { kind: "unknown" };
  const amount = BigInt(amountBaseUnits);
  if (vault.vault?.vaultPaused) {
    return {
      kind: "short",
      text: "The spend vault is paused, so settling this payment would fail.",
    };
  }
  if (BigInt(held.balanceBaseUnits) < amount) {
    return {
      kind: "short",
      text: `The agent's vault holds ${formatVaultAmount(held.balanceBaseUnits, held.symbol)}, less than this ${formatVaultAmount(amountBaseUnits, held.symbol)} payment. Settling would fail until it is topped up.`,
    };
  }
  if (BigInt(held.remainingTodayBaseUnits) < amount) {
    return {
      kind: "short",
      text: `Only ${formatVaultAmount(held.remainingTodayBaseUnits, held.symbol)} of today's on-chain limit is left. Settling this payment would fail until 00:00 UTC.`,
    };
  }
  return { kind: "covered" };
}

export const AGENT_STATUS_COPY: Record<
  NonNullable<ApiAgentVault["vault"]>["agentStatus"],
  string
> = {
  NONE: "Not registered yet",
  ACTIVE: "Active",
  PAUSED: "Paused",
  REVOKED: "Revoked",
};
