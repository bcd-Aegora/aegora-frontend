import { toNumber } from "@/lib/format";

/**
 * Totals amounts per asset so two denominations are never added together. Display only: the
 * backend ledger is the record of what was spent.
 */
export function sumByAsset(items: readonly { amount: string; asset: string }[]): [asset: string, total: number][] {
  const totals = new Map<string, number>();
  for (const item of items) {
    totals.set(item.asset, (totals.get(item.asset) ?? 0) + toNumber(item.amount));
  }
  return [...totals.entries()];
}

/**
 * "12.50 USDC", or "12.50 USDC + 3.00 DAI" when several assets are present. With nothing summed it
 * reports zero in `fallbackAsset` (an asset the workspace really uses), or "—" when there is none.
 */
export function formatTotals(totals: readonly [string, number][], fallbackAsset: string | null): string {
  if (totals.length === 0) return fallbackAsset ? `0.00 ${fallbackAsset}` : "—";
  return totals.map(([asset, total]) => `${total.toFixed(2)} ${asset}`).join(" + ");
}
