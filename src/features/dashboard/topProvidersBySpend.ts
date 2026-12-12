import type { Transaction } from "@/features/transactions/types";

export type ProviderSpendRow = {
  providerName: string;
  asset: string;
  settledCount: number;
  totalMicroUnits: bigint;
  formattedTotal: string;
};

const DECIMALS = 6;
const SCALE = BigInt(10 ** DECIMALS);

function toMicroUnits(amount: string): bigint {
  const trimmed = amount.trim();
  if (!/^\d+(\.\d{1,6})?$/.test(trimmed)) return BigInt(0);
  const [whole, frac = ""] = trimmed.split(".");
  const padded = (frac + "0".repeat(DECIMALS)).slice(0, DECIMALS);
  return BigInt(whole + padded);
}

function formatMicroUnits(micro: bigint): string {
  const whole = micro / SCALE;
  const frac = (micro % SCALE).toString().padStart(DECIMALS, "0").slice(0, 2);
  return `${whole.toString()}.${frac}`;
}

/** Aggregates settled spend per provider+asset using exact BigInt micro-units. */
export function topProvidersBySpend(
  transactions: readonly Transaction[],
  limit = 5,
): ProviderSpendRow[] {
  const map = new Map<string, { providerName: string; asset: string; settledCount: number; totalMicroUnits: bigint }>();

  for (const tx of transactions) {
    if (tx.outcome !== "SETTLED") continue;
    const key = `${tx.providerName}::${tx.asset}`;
    const prev = map.get(key) ?? {
      providerName: tx.providerName,
      asset: tx.asset,
      settledCount: 0,
      totalMicroUnits: BigInt(0),
    };
    prev.settledCount += 1;
    prev.totalMicroUnits += toMicroUnits(tx.amount);
    map.set(key, prev);
  }

  return [...map.values()]
    .sort((a, b) => (b.totalMicroUnits > a.totalMicroUnits ? 1 : b.totalMicroUnits < a.totalMicroUnits ? -1 : 0))
    .slice(0, limit)
    .map((row) => ({
      ...row,
      formattedTotal: `${formatMicroUnits(row.totalMicroUnits)} ${row.asset}`,
    }));
}
